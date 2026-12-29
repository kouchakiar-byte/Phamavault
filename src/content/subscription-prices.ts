/** Monthly base prices in Toman. Apply the discount once, before adding extra seats. */
export const subscriptionDiscount = 50;
const discounted = (base: number) => Math.round((base * (100 - subscriptionDiscount)) / 100);

const fullList = 2_400_000;
const teamList = 14_900_000;
const pharmacyList = 8_500_000;

export const subscriptionPrices = {
  fullList,
  full: discounted(fullList),
  teamList,
  team: discounted(teamList),
  teamUsers: 6,
  extraUser: 1_000_000,
  pharmacyList,
  pharmacy: discounted(pharmacyList),
} as const;
