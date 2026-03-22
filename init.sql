CREATE DATABASE recipe_db;

\c recipe_db;

CREATE TABLE recipes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    ingredients TEXT,
    instructions TEXT,
    view_count INTEGER DEFAULT 0,
    last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Insert sample data into the recipes table
INSERT INTO recipes (title, ingredients, instructions) VALUES
('Spaghetti Carbonara', 'Spaghetti, Eggs, Pancetta, Parmesan Cheese, Black Pepper', '1. Cook spaghetti. 2. Fry pancetta. 3. Mix eggs and cheese. 4. Combine all with pepper.'),
('Chicken Curry', 'Chicken, Curry Powder, Coconut Milk, Onion, Garlic', '1. Sauté onion and garlic. 2. Add chicken and curry powder. 3. Pour coconut milk and simmer until cooked.'),
('Vegetable Stir Fry', 'Mixed Vegetables, Soy Sauce, Garlic, Ginger', '1. Heat oil in a pan. 2. Add garlic and ginger. 3. Stir fry vegetables. 4. Add soy sauce and cook for a few more minutes.'),
('Beef Tacos', 'Ground Beef, Taco Shells, Lettuce, Tomato, Cheese', '1. Cook ground beef with seasoning. 2. Fill taco shells with beef and toppings. 3. Serve with salsa and sour cream.'),
('Pancakes', 'Flour, Eggs, Milk, Baking Powder, Sugar', '1. Mix dry ingredients. 2. Add eggs and milk to form batter. 3. Cook on a griddle until golden brown on both sides.'),
('Caesar Salad', 'Romaine Lettuce, Caesar Dressing, Croutons, Parmesan Cheese', '1. Toss lettuce with dressing. 2. Add croutons and cheese. 3. Serve chilled.'),
('Grilled Salmon', 'Salmon Fillets, Olive Oil, Lemon, Garlic, Herbs', '1. Marinate salmon with olive oil, lemon, garlic, and herbs. 2. Grill until cooked through. 3. Serve with a side of vegetables.'),
('Chocolate Chip Cookies', 'Flour, Sugar, Butter, Eggs, Chocolate Chips', '1. Cream butter and sugar. 2. Add eggs and mix well. 3. Stir in flour and chocolate chips. 4. Bake at 350°F for 10-12 minutes.'),
('Vegetable Soup', 'Mixed Vegetables, Vegetable Broth, Onion, Garlic, Herbs', '1. Sauté onion and garlic. 2. Add vegetables and broth. 3. Simmer until vegetables are tender. 4. Season with herbs and serve hot.'),
('Beef Stew', 'Beef, Potatoes, Carrots, Onion, Beef Broth', '1. Brown beef in a pot. 2. Add onions and cook until soft. 3. Add potatoes, carrots, and broth. 4. Simmer until beef is tender and vegetables are cooked.'),
('Chicken Alfredo', 'Chicken, Fettuccine, Alfredo Sauce, Parmesan Cheese', '1. Cook fettuccine. 2. Sauté chicken until cooked. 3. Add Alfredo sauce and simmer. 4. Combine with pasta and serve with Parmesan cheese.'),
('Caprese Salad', 'Tomatoes, Mozzarella Cheese, Basil, Olive Oil, Balsamic Vinegar', '1. Slice tomatoes and mozzarella. 2. Arrange on a plate with basil leaves. 3. Drizzle with olive oil and balsamic vinegar. 4. Serve chilled.'),
('Shrimp Scampi', 'Shrimp, Garlic, Butter, Lemon, Parsley', '1. Sauté garlic in butter. 2. Add shrimp and cook until pink. 3. Squeeze lemon juice over shrimp and sprinkle with parsley. 4. Serve with pasta or crusty bread.'),
('Vegetarian Lasagna', 'Lasagna Noodles, Marinara Sauce, Ricotta Cheese, Spinach, Mozzarella Cheese', '1. Cook lasagna noodles. 2. Layer noodles with marinara sauce, ricotta cheese, spinach, and mozzarella cheese. 3. Bake at 375°F for 45 minutes until bubbly and golden brown.'),
('BBQ Ribs', 'Pork Ribs, BBQ Sauce, Salt, Pepper', '1. Season ribs with salt and pepper. 2. Grill or bake ribs until tender. 3. Brush with BBQ sauce and cook for a few more minutes until caramelized. 4. Serve with coleslaw and cornbread.');