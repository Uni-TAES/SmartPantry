import type { Recipe } from "@/types/recipe";

export type SuggestionDiet = "None" | "Vegetarian" | "Vegan";

function recipe(id: string, title: string, ingredients: string[]): Recipe {
  return {
    id,
    title,
    image: `https://img.spoonacular.com/recipes/${id}-556x370.jpg`,
    ingredients: ingredients.map((name) => ({ name })),
  };
}

// Fixed dashboard suggestions, so the dashboard never spends the Spoonacular
// quota. They are real Spoonacular recipes, so "View recipe" opens them.
export const SUGGESTED_RECIPES: Record<SuggestionDiet, Recipe[]> = {
  None: [
    recipe("715392", "Easy Slow Cooker Chicken Tortilla Soup", [
      "chicken breast", "onion", "chili powder", "tomatoes", "chicken broth",
      "corn", "green chilis", "black beans", "cilantro",
    ]),
    recipe("715421", "Cheesy Chicken Enchilada Quinoa Casserole", [
      "avocado", "black pepper", "black beans", "canned tomatoes", "chili powder",
      "quinoa", "cumin", "enchilada sauce", "cilantro", "green onion",
      "roma tomato", "salt", "shredded cheese", "chicken breast", "sweet corn",
    ]),
    recipe("716408", "Greek-Style Baked Fish: Fresh, Simple, and Delicious", [
      "bell pepper", "rice", "dried basil", "feta cheese", "fish fillets",
      "olive oil", "dried oregano", "pepper", "red onion", "salt", "tomato",
      "white wine",
    ]),
  ],
  Vegetarian: [
    recipe("716429", "Pasta with Garlic, Scallions, Cauliflower & Breadcrumbs", [
      "butter", "cauliflower florets", "cheese", "olive oil", "garlic", "pasta",
      "red pepper flakes", "salt", "scallions", "white wine", "bread crumbs",
    ]),
    recipe("640941", "Crunchy Brussels Sprouts Side Dish", [
      "black pepper", "brussels sprouts", "dijon mustard", "honey", "olive oil",
      "red wine vinegar", "walnuts",
    ]),
    recipe("715594", "Homemade Garlic and Basil French Fries", [
      "basil", "flour", "garlic powder", "garlic salt", "potatoes", "vegetable oil",
    ]),
  ],
  Vegan: [
    recipe("716426", "Cauliflower, Brown Rice, and Vegetable Fried Rice", [
      "broccoli", "cauliflower", "coconut oil", "brown rice", "garlic",
      "grapeseed oil", "soy sauce", "frozen peas", "salt", "scallions",
      "sesame oil", "sesame seeds",
    ]),
    recipe("782601", "Red Kidney Bean Jambalaya", [
      "brown rice", "carrots", "celery", "celery seed", "kidney beans",
      "dried marjoram", "dried thyme", "eggplant", "garlic", "green beans",
      "black pepper", "ground sage", "liquid smoke", "olive oil",
      "red bell pepper", "onion", "sea salt", "sriracha", "diced tomatoes",
      "vegetable stock",
    ]),
    recipe("716627", "Easy Homemade Rice and Beans", [
      "black beans", "diced tomatoes", "chili powder", "cumin", "black pepper",
      "hot sauce", "olive oil", "onion", "rice", "water",
    ]),
  ],
};
