// Story parts per project (phone-format recordings), merged from site/stories/*.json by scripts/merge-stories.mjs.
export const STORIES = {
 "dam3a": {
  "premise": "A football fan wants one place to follow their club, predict matches, play fantasy and compare with friends, so they open Dam3a on their phone.",
  "parts": [
   {
    "title": "Open the site",
    "start": 0,
    "end": 8,
    "caption": "I love football and I want to predict matches with my friends. So I open Dam3a on my phone. The home page promises one matchday view with every number, and a search box for my club."
   },
   {
    "title": "Find my club",
    "start": 8,
    "end": 23.2,
    "caption": "First I look for my club. I type Liverpool and the search suggests it in the Premier League. Below, the page shows a league table and the latest results, then the list of competitions."
   },
   {
    "title": "Explore a competition",
    "start": 23.2,
    "end": 43.3,
    "caption": "Now I open the Premier League page. There are season predictions, where I order the final table before the first match, and a standings table built from synced match results."
   },
   {
    "title": "Predict a match",
    "start": 43.3,
    "end": 58.6,
    "caption": "Now I want to predict a match. I pick a winner and type an exact score. Every question shows its points. Saving needs an account, so I do not save anything here."
   },
   {
    "title": "Live and leaderboard",
    "start": 58.6,
    "end": 74.9,
    "caption": "While matches are on, I check the live centre. It shows the score, a match timeline and statistics. Then I open the leaderboard, where players are ranked by points and accuracy."
   },
   {
    "title": "Fantasy squad",
    "start": 74.9,
    "end": 95.6,
    "caption": "Next I try fantasy. I pick 16 players across Europe's top five leagues within a one billion euro budget. I filter by position, sort by price and tap players to add them to my squad."
   },
   {
    "title": "Analytics view",
    "start": 95.6,
    "end": 111,
    "caption": "To dig deeper, I open the analytics studio. I choose a competition and apply the view. I get standings built from synchronized match data."
   },
   {
    "title": "Private accounts",
    "start": 111,
    "end": 124,
    "caption": "Finally, my picks. This page is private and asks me to sign in. Accounts use Supabase, and row-level security means each player can only see their own predictions."
   }
  ]
 },
 "elmakina": {
  "premise": "Alex wants to play a bluffing card game with a friend on separate phones, with nothing to install.",
  "parts": [
   {
    "title": "Open and create room",
    "start": 3.6,
    "end": 17.1,
    "caption": "I want to play a bluffing card game with a friend, each on our own phone. I open Elmakina in the browser, type my name, and create a private room. It gets a short room code and an invite link to share."
   },
   {
    "title": "A friend joins",
    "start": 17.1,
    "end": 26.6,
    "caption": "With the code shared, my friend Sam joins from another browser. My screen updates at once, over WebSockets, and the waiting room shows two players. Sam sends a message in the live game chat."
   },
   {
    "title": "Dice pick the starter",
    "start": 26.6,
    "end": 34.9,
    "caption": "Now I want to start the game. I roll the dice, and the server decides who goes first. Alex rolled six, Sam rolled three, so I start."
   },
   {
    "title": "Only my own cards",
    "start": 34.9,
    "end": 42.8,
    "caption": "Once we both press Ready, each of us is dealt three private cards. The server keeps the deck and Sam's hand hidden from my screen. It is my turn, and the action buttons are listed."
   },
   {
    "title": "A claim and a bluff",
    "start": 42.8,
    "end": 52.4,
    "caption": "I claim Thief against Sam. That claim could be a bluff, because the server only lets Sam challenge it or allow it. Sam allows it, and the move goes through."
   },
   {
    "title": "The shared game log",
    "start": 52.4,
    "end": 60.8,
    "caption": "To finish, I look at the game log. Every move is written there for both of us: the dice, the start, my Thief claim, and Alex stole two coins from Sam. One full round, live, on a phone."
   }
  ]
 },
 "football-analytics-platform": {
  "premise": "A data engineer asks whether her football data pipeline would notice bad data, and checks it layer by layer, from the architecture to six injected errors.",
  "parts": [
   {
    "title": "The question",
    "start": 0,
    "end": 11.5,
    "caption": "My question is simple: would my pipeline notice bad data? This is the architecture of my football analytics pipeline, from raw sources at the top to dashboards and models at the bottom."
   },
   {
    "title": "Four layers",
    "start": 11.5,
    "end": 28.3,
    "caption": "Let me look at the layers. Airflow runs the pipeline. DuckDB and Snowflake store the data, with dbt models on top. Then dbt tests, tests written by GPT-4.1-mini, and a check that compares DuckDB with Snowflake."
   },
   {
    "title": "Tables and lineage",
    "start": 28.3,
    "end": 41.1,
    "caption": "Now I open the dbt docs for the match table. The lineage graph shows where it comes from: a staging table feeds it, and the training dataset is built from it."
   },
   {
    "title": "Tests per column",
    "start": 41.1,
    "end": 55.6,
    "caption": "Next I check what guards each column. The data tests column shows U for unique, N for not null, and A for accepted values. Almost every column has a test. But would they catch real mistakes?"
   },
   {
    "title": "Six injected errors",
    "start": 55.6,
    "end": 68.4,
    "caption": "So I inject six errors into the data: missing team name, missing status, an invalid status, missing home and away team, and a missing date. First, the manual tests only. All four pass. Nothing is flagged."
   },
   {
    "title": "AI tests flag them",
    "start": 68.4,
    "end": 84.7,
    "caption": "Now I run the same data with the AI-generated tests added, sixteen in total. Six fail, in red, and each one points at an injected error. The manual tests alone missed all six."
   },
   {
    "title": "16 of 16",
    "start": 84.7,
    "end": 105.5,
    "caption": "Across three batches, with sixteen injected errors in all, the manual tests catch seven. Manual plus AI-generated tests catch all sixteen. So yes, with these layers my pipeline notices bad data."
   }
  ]
 },
 "grad-cam-cross-generator-detection": {
  "premise": "A researcher trains two face classifiers and asks whether their Grad-CAM heatmaps can tell her when to stop trusting them on new data.",
  "parts": [
   {
    "title": "The question",
    "start": 0.3,
    "end": 9.3,
    "caption": "I train two face classifiers on real photos and expert Photoshop edits. Then I test them on new Stable Diffusion and FFHQ faces. My question: can the Grad-CAM heatmaps tell me when to stop trusting them?"
   },
   {
    "title": "Accuracy collapses",
    "start": 9.3,
    "end": 18.6,
    "caption": "First, plain accuracy on the new data. EfficientNet-B0 drops from 0.799 to 0.394 ROC-AUC, worse than guessing, across 1,531 new images."
   },
   {
    "title": "The deceptive model",
    "start": 18.6,
    "end": 28.8,
    "caption": "CustomCNN scores 0.675, which looks better. But its balanced accuracy is exactly 0.5, because it labels every image real. All 1,031 Stable Diffusion images are errors."
   },
   {
    "title": "Heatmaps shift",
    "start": 28.8,
    "end": 41.3,
    "caption": "Now the heatmaps. I average them for original data and new data and swipe across. The area the models look at moves, most clearly for EfficientNet-B0 in the bottom row."
   },
   {
    "title": "Shift versus errors",
    "start": 41.3,
    "end": 54.7,
    "caption": "So does a bigger shift mean more mistakes? It depends on the class. For EfficientNet-B0 the correlation is minus 0.506 on images labeled real and plus 0.444 on images labeled synthetic. Opposite directions."
   },
   {
    "title": "Confidence drifts",
    "start": 54.7,
    "end": 66.1,
    "caption": "The model's confidence also stops matching reality. EfficientNet-B0's calibration error goes from 0.095 on the original test set to 0.376 on the new data."
   },
   {
    "title": "Retraining varies",
    "start": 66.1,
    "end": 76.4,
    "caption": "Then I retrain with different random seeds. CustomCNN on the same new data lands anywhere from 0.37 to 0.80 ROC-AUC. One run can not be the whole story."
   },
   {
    "title": "The verdict",
    "start": 76.4,
    "end": 87.2,
    "caption": "My answer: heatmap agreement is not a reliability guarantee. One heatmap or one model is not enough, so I check several measures, methods, training runs and a confidence baseline."
   }
  ]
 },
 "healthy-lifestyle-rl": {
  "premise": "A curious visitor wants to see whether a reinforcement learning agent can plan safe daily diet, sleep and activity changes for a simulated person, and whether it beats simple hand-written rules.",
  "parts": [
   {
    "title": "The problem",
    "start": 4.9,
    "end": 20.7,
    "caption": "Can a computer agent plan small daily changes to diet, sleep and activity, without ever suggesting anything risky? This is Healthy Lifestyle RL. It says up top it is a simulation, not medical advice, and it runs in three steps."
   },
   {
    "title": "Describe a person",
    "start": 20.7,
    "end": 45.3,
    "caption": "First I describe a simulated person. Age, sex, height and weight, a goal, daily steps and sleep. I nudge the age, weight, steps and sleep with the plus and minus buttons, and the little 3D objects follow."
   },
   {
    "title": "Run and watch",
    "start": 45.3,
    "end": 63.6,
    "caption": "With the person set, I press Run. The trained PPO policy runs right in my browser, with no server. The replay steps through all 60 days, showing each choice, like rebalance carbs, plus today's state."
   },
   {
    "title": "Rule-based baseline",
    "start": 63.6,
    "end": 75.1,
    "caption": "Now I want to check it against something simple. I switch to the rule-based baseline, same person and same random seed. At day 60 it ends on 66.65 kilos and 7.9 hours of sleep, versus 67.26 and 6.7 for the agent."
   },
   {
    "title": "Compare results",
    "start": 75.1,
    "end": 88.3,
    "caption": "Back on the agent, I scroll to the totals. Reward is 188.4 for PPO against 206.1 for the rules. Safety interventions are zero days clipped out of 60, weight change is minus 0.74 kilos, mean adherence is 0.96."
   },
   {
    "title": "The honest result",
    "start": 88.3,
    "end": 105.3,
    "caption": "So on this person the simple rules win. Over 20 evaluation episodes per persona, PPO averages 203.6 reward against 207.1 for the rules. The page says so plainly: this heuristic is hard to beat on this reward."
   }
  ]
 },
 "kitchen-guide": {
  "premise": "A home cook in Phoenix wants a week of dinners that fits a 70 dollar budget, priced at her own supermarket.",
  "parts": [
   {
    "title": "The problem",
    "start": 0,
    "end": 11.7,
    "caption": "I want a week of dinners that fits my budget, priced at my own supermarket, not guessed. I open Kitchen Guide on my phone. It promises a week of dinners, one shopping list and real prices, in three steps."
   },
   {
    "title": "ZIP and store",
    "start": 11.7,
    "end": 26.4,
    "caption": "So I tap plan my week. First comes my ZIP code. The app lists nearby Fry's stores, nearest first, and I pick mine. Then it asks how many people, two, and which nights I cook."
   },
   {
    "title": "Budget and mood",
    "start": 26.4,
    "end": 40,
    "caption": "Next the money. I type seventy dollars as my weekly budget, then pick budget friendly and comfort food as the mood. The planner uses these answers to choose dinners that fit."
   },
   {
    "title": "Building the week",
    "start": 40,
    "end": 49.6,
    "caption": "Last, no dietary limits, and I have a stovetop and an oven. I tap build my week. The app says what it does: prices every ingredient at my store, matches dinners to my answers, and builds one list."
   },
   {
    "title": "My priced week",
    "start": 49.6,
    "end": 67.6,
    "caption": "My week is ready: six dinners for two, and the estimated shopping cost is 60 dollars 40, comfortably under my 70 dollar budget. Each dinner shows its own ingredient cost, and any night can be swapped with one tap."
   },
   {
    "title": "Cooking for more",
    "start": 67.6,
    "end": 86.6,
    "caption": "Now I open the first dinner, lablabi, a chickpea soup. Friends are coming, so I raise the servings from two to five and every ingredient amount rescales. Below, cook mode walks me through it step by step."
   },
   {
    "title": "One shopping list",
    "start": 86.6,
    "end": 107.8,
    "caption": "Back on my week, I open the shopping list: thirty-two items for about 60 dollars 40 at my store. Everything is grouped by aisle, with pack size and price, and I tick items off as I shop."
   },
   {
    "title": "Prices down the street",
    "start": 107.8,
    "end": 129.8,
    "caption": "Is my store the cheapest? On grocery prices, my ZIP shows eight stores nearby. I search eggs, and the live comparison shows 2 dollars 79 at the 20th Street store, 60 cents under the priciest."
   }
  ]
 },
 "potato-quality-inspection": {
  "premise": "A quality inspector gets a defect-report PDF for a batch of potatoes and wants to know which batch it belongs to and whether the batch is good enough.",
  "parts": [
   {
    "title": "The defect report",
    "start": 4.3,
    "end": 12.6,
    "caption": "I'm a quality inspector and a defect-report PDF just landed on my desk. I need to know which batch it belongs to and whether that batch is any good. So I open the app, Potato Batch Quality Intelligence."
   },
   {
    "title": "Reading the PDF",
    "start": 12.6,
    "end": 26.5,
    "caption": "To keep it safe I tick the synthetic demo files box, so no company data is used. I pick batch 1042, and the app reads the PDF and pulls out the batch number, PO number, PO line, plant and expected date."
   },
   {
    "title": "Rated Good",
    "start": 26.5,
    "end": 42.4,
    "caption": "With the fields extracted, the app applies its rules and rates batch 1042 as Good, with the reason written underneath. Then it shows the matched batch record. The match is strong, on batch, PO number, PO line and plant."
   },
   {
    "title": "A worse batch",
    "start": 42.4,
    "end": 53.8,
    "caption": "Now I switch to batch 1044. Same steps, but this time the status is Poor. The reasons are listed: the tier is poor, total defects are above the poor-quality threshold, and the appearance average is below the preferred level."
   },
   {
    "title": "Farms and images",
    "start": 53.8,
    "end": 73.1,
    "caption": "One batch is checked, so I look wider. The farm tab compares low-scoring batches with stronger ones from the same farm and plant. Here the gap is 27.5 points. The last tab is for classifying defect images from a folder of reports."
   }
  ]
 },
 "skinshop": {
  "premise": "Amel, a shopper in Tunisia, opens SkinShop on her phone, wants her beauty products in Arabic, and pays cash on delivery while the shop staff watch the order arrive.",
  "parts": [
   {
    "title": "Opening the shop",
    "start": 0.6,
    "end": 8.5,
    "caption": "I want to order skin care from a shop in Tunisia, on my phone. SkinShop opens in French with prices in dinars, and a rewards banner right under the hero."
   },
   {
    "title": "Switching to Arabic",
    "start": 8.5,
    "end": 18.9,
    "caption": "French is the default, but I prefer Arabic. One tap on the language menu and the whole page flips right to left, menus, filters and product cards included."
   },
   {
    "title": "Browsing the catalogue",
    "start": 18.9,
    "end": 31.1,
    "caption": "Now I switch to English so you can read along, and browse the catalogue. There are filters by brand, area and type, and each product shows its price, delivery terms and sourcing time."
   },
   {
    "title": "Filling the bag",
    "start": 31.1,
    "end": 44.2,
    "caption": "I like the face cleanser, so I raise the quantity to two and add it to the bag. Then I add the hair shampoo, and the bag counter goes to three."
   },
   {
    "title": "Seeing the delivery cost",
    "start": 44.2,
    "end": 52,
    "caption": "In the bag I ask for a quote. The server prices everything again: fifty nine dinars of products plus eight dinars delivery, sixty seven dinars in total."
   },
   {
    "title": "Delivery details",
    "start": 52,
    "end": 65.6,
    "caption": "I continue as a guest, no account needed. I type a demo name, email, phone, address and city, then go to the review step."
   },
   {
    "title": "Cash on delivery",
    "start": 65.6,
    "end": 76.3,
    "caption": "The review shows cash on delivery as the only payment method, nothing is charged now. I confirm, and I get an order reference with the status awaiting sourcing."
   },
   {
    "title": "Staff see the order",
    "start": 76.3,
    "end": 91.9,
    "caption": "On the other side, staff sign in to a separate admin area. The overview counts five open orders, and the orders list shows my new one with the customer name, ready for sourcing."
   }
  ]
 },
 "und-curricular-analytics": {
  "premise": "A University of North Dakota advisor helping a first-year student see how computer science courses depend on each other across eight semesters.",
  "parts": [
   {
    "title": "Open the app",
    "start": 0.6,
    "end": 9.8,
    "caption": "A first-year student asks me which courses really hold up a computer science degree. So I open the UND Curricular Paths app. It starts empty and tells me to choose a degree program."
   },
   {
    "title": "Pick a program",
    "start": 9.8,
    "end": 19.5,
    "caption": "I narrow it down with four dropdowns. College of Engineering and Mines, then the electrical engineering and computer science school, then Bachelor of Science, then Computer Science."
   },
   {
    "title": "Read the map",
    "start": 19.5,
    "end": 37.4,
    "caption": "Now the plan is a map. Each column is a semester, from Fall Year 1 to Spring Year 4, each circle is a course with its credits, and the lines are prerequisites. I swipe across the whole degree."
   },
   {
    "title": "Tap a course",
    "start": 37.4,
    "end": 52.6,
    "caption": "To see what one course affects, I tap it. Computer Science II lights up its prerequisites in red and everything it blocks in blue, with a card showing units. Then I tap CSCI 363 the same way."
   },
   {
    "title": "Longest chain",
    "start": 52.6,
    "end": 60.8,
    "caption": "Down in the side panel, the app lists the longest prerequisite chain. Six courses in a row, from CSCI 161 through 265, 363, 463 and 492 to 493. That is the green line on the map."
   },
   {
    "title": "Credit summary",
    "start": 60.8,
    "end": 71.2,
    "caption": "Above it sits the summary. 124 credits, 40 courses, eight terms, and a heaviest term of 17 credits with a 15.5 average. Now I can show the student what to take early and why."
   }
  ]
 },
 "wardrobe-app": {
  "premise": "Someone with a small wardrobe wants to know what to wear today, and wants an app that keeps their clothes and photos private.",
  "parts": [
   {
    "title": "Open the app",
    "start": 0,
    "end": 9.3,
    "caption": "I have a small wardrobe and every morning I ask the same thing: what do I wear? This is Wardrobe Assistant. It needs no sign-up, and it starts with an example wardrobe, so I tap See today's outfit."
   },
   {
    "title": "Pick an occasion",
    "start": 9.3,
    "end": 17.6,
    "caption": "Today I have a business meeting, so I pick Business out of six occasions. The outfit changes to a sweater and chinos, built only from the clean pieces in the example wardrobe."
   },
   {
    "title": "Why it works",
    "start": 17.6,
    "end": 25.2,
    "caption": "I want to know why this works, so I open Why this works. It lists the style rules behind the outfit, and each rule names the published guide it comes from."
   },
   {
    "title": "What is missing",
    "start": 25.2,
    "end": 35.3,
    "caption": "Now I try Formal. This wardrobe can't dress for it, so the app names what is missing: a dress shirt, trousers, a suit jacket. Each one comes with the reason and a button to find it in my size."
   },
   {
    "title": "Plan the week",
    "start": 35.3,
    "end": 47.5,
    "caption": "With today sorted, I open This week. It plans seven days from my pieces, and I lock Monday because I like it. The other days can be reshuffled around it."
   },
   {
    "title": "Try it on",
    "start": 47.5,
    "end": 56.5,
    "caption": "Before I commit, I open Try on. The outfit is drawn on a plain three D mannequin right in the browser, and I can turn it around to see it from the side."
   },
   {
    "title": "Add from a photo",
    "start": 56.5,
    "end": 75,
    "caption": "Now I want to add my own clothes. I choose Add from photos. The first time, the app downloads its models, about 250 megabytes. It cuts the item out on my device, detects type and color, I add my size, and it's saved. I sped up the wait."
   },
   {
    "title": "Stays in your browser",
    "start": 75,
    "end": 87.3,
    "caption": "The wardrobe now holds my piece, saved in this browser. The privacy page explains why: no accounts, no server copy of my clothes, photos or measurements. They stay in my browser, and I can erase them any time."
   }
  ]
 },
 "youtube-etl-project": {
  "premise": "I want to take raw YouTube channel data, clean it, store it in a database, and see on a dashboard which days of the week videos get published.",
  "parts": [
   {
    "title": "The problem",
    "start": 0,
    "end": 8.9,
    "caption": "Raw channel data is messy, so I built a small pipeline: extract, transform, load. I run it in offline demo mode with synthetic records, so no API key is needed."
   },
   {
    "title": "Run the pipeline",
    "start": 8.9,
    "end": 18.2,
    "caption": "I run one command. The live API step is skipped, the data is cleaned, saved to a CSV file, and loaded into a SQLite database. The last line says the ETL completed."
   },
   {
    "title": "The cleaned CSV",
    "start": 18.2,
    "end": 27.2,
    "caption": "Now I look at the cleaned file the pipeline wrote. Three videos, each with a title, a publish time, and a new column the transform step worked out: the day of the week."
   },
   {
    "title": "Loaded into SQLite",
    "start": 27.2,
    "end": 40.5,
    "caption": "I also want to check the database. A quick SQL query on the SQLite file returns the same three videos with their publishing days: Friday, Wednesday and Monday."
   },
   {
    "title": "Open the dashboard",
    "start": 40.5,
    "end": 49,
    "caption": "With the data stored, I open the Streamlit dashboard. It reads straight from that database and warns me this is synthetic demo data. Total videos: three."
   },
   {
    "title": "The video table",
    "start": 49,
    "end": 60.5,
    "caption": "Below that is the table of videos. I tap a cell and move right to see the publish time, the channel, and the publishing day for each row."
   },
   {
    "title": "Videos by day",
    "start": 60.5,
    "end": 70.8,
    "caption": "Finally I scroll to the chart. It counts videos by publishing day: one on Friday, one on Monday, one on Wednesday. Raw data in, an answer out."
   }
  ]
 }
};
