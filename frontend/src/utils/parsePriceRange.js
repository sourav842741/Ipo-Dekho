export function parsePriceRange(range) {
  if (!range) return { lower: 0, upper: 0 };
  const nums = range.replace(/[₹,\s]/g, '').split(/[–\-]|\s+to\s+/i);
  const lower = parseFloat(nums[0]) || 0;
  const upper = nums.length > 1 ? parseFloat(nums[1]) || 0 : lower;
  return { lower, upper };
}
