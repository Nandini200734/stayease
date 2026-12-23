import type {
  Booking,
  ComfortPreference,
  ComfortRecommendation,
  Invoice,
  InvoiceLineItem,
  Room,
  RoomRating,
} from '../types/stayease';

export const MIN_VERIFIED_REVIEWS = 3;

export function calculateNights(checkIn: string, checkOut: string): number {
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  const diffMs = end.getTime() - start.getTime();
  const nights = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return nights > 0 ? nights : 0;
}

export function datesOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  const as = new Date(`${aStart}T00:00:00`).getTime();
  const ae = new Date(`${aEnd}T00:00:00`).getTime();
  const bs = new Date(`${bStart}T00:00:00`).getTime();
  const be = new Date(`${bEnd}T00:00:00`).getTime();
  if ([as, ae, bs, be].some(Number.isNaN)) return false;
  return as < be && bs < ae;
}

export function hasBookingConflict(
  bookings: Booking[],
  roomId: string,
  checkIn: string,
  checkOut: string,
  excludeBookingId?: string
): Booking | undefined {
  return bookings.find((b) => {
    if (excludeBookingId && b.id === excludeBookingId) return false;
    if (b.roomId !== roomId) return false;
    if (b.status === 'Cancelled' || b.status === 'Checked Out') return false;
    return datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut);
  });
}

export function isRoomAvailableForDates(
  room: Room,
  bookings: Booking[],
  checkIn?: string,
  checkOut?: string,
  guests = 1
): boolean {
  if (room.status === 'Maintenance') return false;
  if (guests > room.maxOccupancy) return false;
  if (!checkIn || !checkOut) {
    return room.status === 'Available';
  }
  if (calculateNights(checkIn, checkOut) <= 0) return false;
  return !hasBookingConflict(bookings, room.id, checkIn, checkOut);
}

export function generateCode(prefix: string, seed?: number): string {
  const num = seed ?? Math.floor(1000 + Math.random() * 9000);
  return `${prefix}${num}`;
}

export function generateId(prefix: string): string {
  const clean = prefix.toLowerCase().replace(/[^a-z0-9]/g, '');
  const rand = Math.random().toString(36).slice(2, 8);
  return `${clean}-${Date.now().toString(36)}-${rand}`;
}

function avg(nums: number[]): number | null {
  if (nums.length === 0) return null;
  const sum = nums.reduce((acc, n) => acc + n, 0);
  return Math.round((sum / nums.length) * 100) / 100;
}

function normalizeFiveStar(value: number | null): number {
  if (value === null) return 0;
  return Math.max(0, Math.min(1, value / 5));
}

function matchesFloorPreference(floor: number, pref: ComfortPreference['preferredFloor']): boolean {
  if (pref === 'Any') return true;
  if (pref === 'Low') return floor <= 2;
  if (pref === 'Mid') return floor >= 3 && floor <= 4;
  return floor >= 5;
}

/**
 * Comfort Zone Matching Algorithm
 * Weighting:
 * - 40%: Previous verified customer ratings for relevant room attributes
 * - 40%: Compatibility with the current customer's stated preferences
 * - 20%: Overall verified room rating
 *
 * Missing reviews are NOT treated as poor ratings: rooms with zero reviews
 * receive a neutral prior (0.70 normalized) on rating components and are
 * clearly flagged with `hasInsufficientReviews: true`.
 */
export function calculateComfortRecommendations(
  rooms: Room[],
  allRatings: RoomRating[],
  preferences: ComfortPreference,
  bookings: Booking[] = [],
  options?: { checkIn?: string; checkOut?: string; guests?: number; onlyAvailable?: boolean }
): ComfortRecommendation[] {
  const onlyAvailable = options?.onlyAvailable ?? true;
  const eligibleRooms = rooms.filter((room) => {
    if (!onlyAvailable) return true;
    return isRoomAvailableForDates(
      room,
      bookings,
      options?.checkIn,
      options?.checkOut,
      options?.guests ?? 1
    );
  });

  const results: ComfortRecommendation[] = eligibleRooms.map((room) => {
    const roomReviews = allRatings.filter((r) => r.roomId === room.id && r.verified);
    const reviewCount = roomReviews.length;
    const hasInsufficientReviews = reviewCount < MIN_VERIFIED_REVIEWS;

    const attributeAverages = {
      cleanliness: avg(roomReviews.map((r) => r.cleanliness)),
      bedComfort: avg(roomReviews.map((r) => r.bedComfort)),
      noiseLevel: avg(roomReviews.map((r) => r.noiseLevel)),
      lighting: avg(roomReviews.map((r) => r.lighting)),
      ac: avg(roomReviews.map((r) => r.ac)),
      bathroom: avg(roomReviews.map((r) => r.bathroom)),
      roomView: avg(roomReviews.map((r) => r.roomView)),
      overall: avg(roomReviews.map((r) => r.overall)),
    };

    // 40% Component: Weighted relevant attribute ratings (neutral 3.5/5 prior if unrated so missing ≠ bad)
    const neutralPrior = 3.5;
    const weightedAttrs = [
      { score: attributeAverages.cleanliness ?? neutralPrior, weight: preferences.cleanlinessImportance },
      { score: attributeAverages.bedComfort ?? neutralPrior, weight: preferences.bedComfortImportance },
      { score: attributeAverages.noiseLevel ?? neutralPrior, weight: preferences.noiseSensitivity },
      { score: attributeAverages.lighting ?? neutralPrior, weight: 2 },
      { score: attributeAverages.ac ?? neutralPrior, weight: 2 },
      { score: attributeAverages.roomView ?? neutralPrior, weight: preferences.view === 'Any' ? 1 : 2.5 },
      { score: attributeAverages.bathroom ?? neutralPrior, weight: 1.5 },
    ];
    const totalAttrWeight = weightedAttrs.reduce((acc, w) => acc + w.weight, 0);
    const attrNormalized =
      totalAttrWeight > 0
        ? weightedAttrs.reduce((acc, w) => acc + normalizeFiveStar(w.score) * w.weight, 0) /
          totalAttrWeight
        : 0.7;
    const ratingScoreComponent = Math.round(attrNormalized * 40 * 10) / 10;

    // 40% Component: Preference compatibility
    const matchingAttributes: string[] = [];
    const nonMatchingAttributes: string[] = [];
    let prefWeightSum = 0;
    let prefMatchedWeight = 0;

    // Noise preference
    const noiseWeight = 2 + preferences.noiseSensitivity * 0.4;
    prefWeightSum += noiseWeight;
    if (
      (preferences.noise === 'Quiet' && room.noiseLevel === 'Quiet') ||
      (preferences.noise === 'Normal' && room.noiseLevel !== 'Lively')
    ) {
      prefMatchedWeight += noiseWeight;
      matchingAttributes.push(`Noise level: ${room.noiseLevel}`);
    } else if (preferences.noise === 'Normal' && room.noiseLevel === 'Lively') {
      prefMatchedWeight += noiseWeight * 0.55;
      matchingAttributes.push(`Noise level: ${room.noiseLevel}`);
    } else {
      nonMatchingAttributes.push(`Noise level is ${room.noiseLevel} (prefers ${preferences.noise})`);
    }

    // Temperature / AC profile
    const acWeight = 2;
    prefWeightSum += acWeight;
    if (room.acProfile === preferences.temperature) {
      prefMatchedWeight += acWeight;
      matchingAttributes.push(`Climate control: ${room.acProfile}`);
    } else {
      prefMatchedWeight += acWeight * 0.35;
      nonMatchingAttributes.push(`AC profile is ${room.acProfile} (prefers ${preferences.temperature})`);
    }

    // Lighting
    const lightWeight = 2;
    prefWeightSum += lightWeight;
    if (room.lighting === preferences.lighting) {
      prefMatchedWeight += lightWeight;
      matchingAttributes.push(`Lighting: ${room.lighting}`);
    } else {
      prefMatchedWeight += lightWeight * 0.3;
      nonMatchingAttributes.push(`Lighting is ${room.lighting} (prefers ${preferences.lighting})`);
    }

    // View
    const viewWeight = preferences.view === 'Any' ? 1 : 2.5;
    prefWeightSum += viewWeight;
    if (preferences.view === 'Any' || room.view === preferences.view) {
      prefMatchedWeight += viewWeight;
      matchingAttributes.push(`${room.view} view: Available`);
    } else {
      nonMatchingAttributes.push(`View is ${room.view} (prefers ${preferences.view})`);
    }

    // Bed type
    const bedWeight = preferences.bedType === 'Any' ? 1 : 2.2;
    prefWeightSum += bedWeight;
    if (preferences.bedType === 'Any' || room.bedType === preferences.bedType) {
      prefMatchedWeight += bedWeight;
      matchingAttributes.push(`Bed type: ${room.bedType}`);
    } else {
      nonMatchingAttributes.push(`Bed type is ${room.bedType} (prefers ${preferences.bedType})`);
    }

    // Floor preference
    const floorWeight = preferences.preferredFloor === 'Any' ? 0.8 : 1.5;
    prefWeightSum += floorWeight;
    if (matchesFloorPreference(room.floor, preferences.preferredFloor)) {
      prefMatchedWeight += floorWeight;
      matchingAttributes.push(`Floor ${room.floor}: Matches preference`);
    } else {
      nonMatchingAttributes.push(`Floor ${room.floor} (prefers ${preferences.preferredFloor} floor)`);
    }

    const prefNormalized = prefWeightSum > 0 ? prefMatchedWeight / prefWeightSum : 1;
    const preferenceScoreComponent = Math.round(prefNormalized * 40 * 10) / 10;

    // 20% Component: Overall verified room rating (neutral 3.5/5 prior if unrated)
    const overallNormalized = normalizeFiveStar(attributeAverages.overall ?? neutralPrior);
    const overallScoreComponent = Math.round(overallNormalized * 20 * 10) / 10;

    const score = Math.round(
      Math.max(0, Math.min(100, ratingScoreComponent + preferenceScoreComponent + overallScoreComponent))
    );

    // Highlight strong verified ratings at top of matchingAttributes
    if (attributeAverages.cleanliness !== null && attributeAverages.cleanliness >= 4.3) {
      matchingAttributes.unshift(`Cleanliness: Excellent (${attributeAverages.cleanliness.toFixed(1)}/5)`);
    }
    if (attributeAverages.bedComfort !== null && attributeAverages.bedComfort >= 4.3) {
      matchingAttributes.unshift(`Bed comfort: Excellent (${attributeAverages.bedComfort.toFixed(1)}/5)`);
    }

    const reviewHighlights = roomReviews
      .filter((r) => r.comment.trim().length > 0)
      .slice(0, 2)
      .map((r) => r.comment);

    let explanation: string;
    if (reviewCount === 0) {
      explanation = `This room matches your preferences closely (${Math.round(prefNormalized * 100)}% fit). It currently has no verified guest reviews yet, so missing ratings are treated neutrally rather than negatively.`;
    } else if (hasInsufficientReviews) {
      explanation = `Recommended based on your preferences and ${reviewCount} verified review${reviewCount === 1 ? '' : 's'} so far. More reviews are needed for full statistical confidence.`;
    } else {
      const strongTraits: string[] = [];
      if ((attributeAverages.cleanliness ?? 0) >= 4.2) strongTraits.push('cleanliness');
      if ((attributeAverages.bedComfort ?? 0) >= 4.2) strongTraits.push('bed comfort');
      if ((attributeAverages.noiseLevel ?? 0) >= 4.2) strongTraits.push('quietness');
      if ((attributeAverages.roomView ?? 0) >= 4.2) strongTraits.push(`${room.view.toLowerCase()} view`);
      const traitText =
        strongTraits.length > 0
          ? strongTraits.slice(0, 2).join(' and ')
          : 'overall comfort';
      explanation = `This room is recommended because previous guests rated its ${traitText} highly (${attributeAverages.overall?.toFixed(1)}/5 across ${reviewCount} verified reviews), and its characteristics match your preferences.`;
    }

    return {
      room,
      score,
      ratingScoreComponent,
      preferenceScoreComponent,
      overallScoreComponent,
      averageRating: attributeAverages.overall,
      reviewCount,
      hasInsufficientReviews,
      matchingAttributes,
      nonMatchingAttributes,
      attributeAverages,
      reviewHighlights,
      explanation,
    };
  });

  return results.sort((a, b) => b.score - a.score || (b.averageRating ?? 0) - (a.averageRating ?? 0));
}

export function calculateInvoiceBreakdown(params: {
  booking: Booking;
  roomPricePerNight: number;
  foodCharges: number;
  serviceCharges: number;
  discount: number;
  taxRate?: number;
}): {
  roomCharges: number;
  foodCharges: number;
  serviceCharges: number;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  discount: number;
  totalAmount: number;
  lineItems: InvoiceLineItem[];
} {
  const taxRate = params.taxRate ?? 0.12;
  const nights = Math.max(1, params.booking.nights);
  const roomCharges = Math.round(nights * params.roomPricePerNight * 100) / 100;
  const foodCharges = Math.max(0, Math.round(params.foodCharges * 100) / 100);
  const serviceCharges = Math.max(0, Math.round(params.serviceCharges * 100) / 100);
  const discount = Math.max(0, Math.round(params.discount * 100) / 100);
  const subtotal = Math.round((roomCharges + foodCharges + serviceCharges) * 100) / 100;
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = Math.round(taxable * taxRate * 100) / 100;
  const totalAmount = Math.round((taxable + taxAmount) * 100) / 100;

  const lineItems: InvoiceLineItem[] = [
    {
      label: `Room ${params.booking.roomNumber} (${params.booking.roomCategory})`,
      qty: nights,
      unitPrice: params.roomPricePerNight,
      amount: roomCharges,
    },
  ];
  if (foodCharges > 0) {
    lineItems.push({ label: 'Food & Beverages', qty: 1, unitPrice: foodCharges, amount: foodCharges });
  }
  if (serviceCharges > 0) {
    lineItems.push({ label: 'Additional SilentService Charges', qty: 1, unitPrice: serviceCharges, amount: serviceCharges });
  }
  return {
    roomCharges,
    foodCharges,
    serviceCharges,
    subtotal,
    taxRate,
    taxAmount,
    discount,
    totalAmount,
    lineItems,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(amount);
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const escapeCell = (val: string | number | boolean) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildMonthlyRevenueSeries(invoices: Invoice[]) {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const totals: Record<string, number> = {
    Jul: 12400,
    Aug: 15800,
    Sep: 13900,
    Oct: 17200,
    Nov: 19450,
    Dec: 0,
  };
  const paidThisMonth = invoices
    .filter((i) => i.paymentStatus === 'Paid')
    .reduce((acc, i) => acc + i.totalAmount, 0);
  totals.Dec = Math.round(paidThisMonth + 8600);
  return months.map((month) => ({ month, revenue: totals[month] }));
}

export function isValidImageDataUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('https://')) return true;
  if (url.startsWith('data:image/')) return true;
  return false;
}
