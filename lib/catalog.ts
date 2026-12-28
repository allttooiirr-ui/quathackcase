import rawData from "../data/menu.json";

export type MenuItem = {
  id: string;
  restaurant: string;
  category: string;
  name: string;
  price_kzt: number;
  old_price_kzt: number | null;
  portion: string;
  weight_g: number | null;
  volume_ml: number | null;
  composition: string;
  spicy: string;
  main_protein_auto: string;
  source_url: string;
  spiciness: string;
  spiciness_note: string;
  description: string;
};

export type Restaurant = {
  name: string;
  cuisine: string;
  branches: { address: string; opens: string; closes: string }[];
  positions: number;
  source_url: string;
};

type CatalogData = {
  updated: string;
  currency: string;
  notes: string[];
  delivery: {
    hours: string;
    opens: string;
    closes: string;
    courier_from_kzt: number;
    free_from_city_kzt: number;
    free_from_suburb_kzt: number;
    suburb: string[];
    min_minutes: number;
    pickup: boolean;
    final_price: string;
  };
  restaurants: Restaurant[];
  menu: MenuItem[];
};

const data = rawData as CatalogData;

export const catalogMenu = data.menu;
export const restaurants = data.restaurants;
export const delivery = data.delivery;
export const dataUpdated = data.updated;
export const dataNotes = data.notes;

// The source itself identifies these two name/description conflicts.
export const descriptionWarningIds = new Set(["MK009", "MK194"]);

export const categories = Array.from(
  new Set(catalogMenu.map((item) => item.category).filter(Boolean))
).sort((a, b) => a.localeCompare(b, "ru"));

const categoryFrequency = new Map<string, number>();
for (const item of catalogMenu) {
  categoryFrequency.set(item.category, (categoryFrequency.get(item.category) || 0) + 1);
}
export const categoriesByCount = categories.slice().sort(
  (a, b) => (categoryFrequency.get(b) || 0) - (categoryFrequency.get(a) || 0) || a.localeCompare(b, "ru")
);

export function formatPrice(value: number): string {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(value) + " ₸";
}

export function filterMenu(options: {
  query?: string;
  restaurant?: string;
  category?: string;
  spiciness?: string;
  sort?: string;
}): MenuItem[] {
  const query = (options.query || "").trim().toLocaleLowerCase("ru");
  let result = catalogMenu.filter((item) => {
    const matchesRestaurant = !options.restaurant || item.restaurant === options.restaurant;
    const matchesCategory = !options.category || item.category === options.category;
    const matchesSpiciness = !options.spiciness || item.spiciness === options.spiciness;
    const haystack = [
      item.name,
      item.restaurant,
      item.category,
      item.description,
      item.composition
    ].join(" ").toLocaleLowerCase("ru");
    const matchesQuery = !query || haystack.includes(query);
    return matchesRestaurant && matchesCategory && matchesSpiciness && matchesQuery;
  });

  if (options.sort === "price-asc") {
    result = result.slice().sort((a, b) => a.price_kzt - b.price_kzt);
  } else if (options.sort === "price-desc") {
    result = result.slice().sort((a, b) => b.price_kzt - a.price_kzt);
  }

  return result;
}

export function getRestaurantCount(name: string): number {
  return catalogMenu.filter((item) => item.restaurant === name).length;
}
