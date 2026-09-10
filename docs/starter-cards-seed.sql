-- De-Hoard: starter_cards seed content
-- Hand-written, not AI-generated at seed time. 4 cards per intent tag
-- (matches the 5 seed rows in intent_tags: side-business, health-fitness,
-- creative-project, learning-skill, home-life).
--
-- Columns match starter_cards as defined in schema.sql:
--   id (default), intent_tag_id, next_action, next_action_type, sort_order
-- starter_cards has no "source caption" column today -- each block below
-- carries the plausible saved-post caption as a comment for context/review
-- only; it is NOT inserted. If we want that shown in the UI later, add a
-- nullable `source_caption text` column to starter_cards (and mirror it
-- into `saves.raw_text` when copying starter cards in on day one).
--
-- Voice: warm, no guilt, no "you should have already." Actions are
-- concrete and doable in under 20 minutes -- never vague self-improvement.
-- Run this against Supabase to REPLACE the 15 rows already inserted in
-- schema.sql -- review the delete below before running.

delete from starter_cards where intent_tag_id in
  ('side-business','health-fitness','creative-project','learning-skill','home-life');

insert into starter_cards (intent_tag_id, next_action, next_action_type, sort_order) values

-- side-business ------------------------------------------------
-- caption: "POV: you started a candle business with $200 and now
--   you're doing 6 figures 🕯️ #smallbusiness #sidehustle"
('side-business', 'Write the one sentence you would say if a stranger asked what your business does.', 'reflect', 1),
-- caption: "3 things I wish I knew before I quit my job to sell on Etsy"
('side-business', 'Open your notes app and list three things that would have to be true before you'' d quit your job.', 'reflect', 2),
-- caption: "how I got my first paying client with zero followers"
('side-business', 'Message one person you already know and ask if they'' d pay for the thing you keep thinking about selling.', 'decide', 3),
-- caption: "the $9 Canva template that funds my whole business"
('side-business', 'Make the cheapest, roughest version of the product and put a price on it.', 'create', 4),

-- health-fitness -------------------------------------------------
-- caption: "10 minute apartment workout, no equipment, no excuses"
('health-fitness', 'Do the first three minutes of the workout and let yourself stop there if you want.', 'create', 1),
-- caption: "what I eat in a day for muscle gain (high protein, easy)"
('health-fitness', 'Pick one meal from this week and swap in one higher-protein item next time you buy groceries.', 'decide', 2),
-- caption: "the mobility routine that fixed my desk-job back pain"
('health-fitness', 'Try the first stretch only, for as long as it feels fine, then stop.', 'create', 3),
-- caption: "why walking 20 minutes a day changed my whole mood"
('health-fitness', 'Put on shoes and walk to the end of your block and back -- nothing more.', 'create', 4),

-- creative-project -------------------------------------------------
-- caption: "start your novel with this one prompt, I promise it works"
('creative-project', 'Write one paragraph using the prompt -- bad on purpose is allowed.', 'create', 1),
-- caption: "watercolor technique for beginners who think they can'' t draw"
('creative-project', 'Do a two-minute version with whatever'' s on your desk -- pen, marker, whatever.', 'create', 2),
-- caption: "how I finally finished my album after years of stalling"
('creative-project', 'Name the exact reason this project stalled, in one honest sentence.', 'reflect', 3),
-- caption: "post your unfinished art, nobody'' s is perfect either"
('creative-project', 'Text a photo of the unfinished thing to one person and ask what they see in it.', 'share', 4),

-- learning-skill -------------------------------------------------
-- caption: "learn conversational Spanish in 90 days with this method"
('learning-skill', 'Say the one phrase from the video out loud, twice, without replaying it.', 'consume', 1),
-- caption: "beginner guitar chords that unlock 1000 songs"
('learning-skill', 'Get your hands on whatever you'' re learning with and hold the first shape for ten seconds.', 'create', 2),
-- caption: "the one Excel formula every analyst should know"
('learning-skill', 'Open a blank sheet and type the formula from memory before checking if you got it right.', 'create', 3),
-- caption: "how I taught myself to code in a year, no bootcamp"
('learning-skill', 'Pick the single topic in the video you understood the least and write its name down.', 'decide', 4),

-- home-life -------------------------------------------------
-- caption: "the fridge organization hack that stopped our food waste"
('home-life', 'Clear one shelf of your fridge and put the oldest thing where you'' ll actually see it.', 'create', 1),
-- caption: "cancel these subscriptions you forgot you had"
('home-life', 'Open your bank app and screenshot one subscription you don'' t recognize.', 'decide', 2),
-- caption: "5 minute reset routine before bed that changed everything"
('home-life', 'Put one object back where it belongs, then stop -- one object counts.', 'create', 3),
-- caption: "the folder system that finally organized my important documents"
('home-life', 'Set a ten-minute timer and gather any loose paper mail into one pile, unsorted is fine.', 'decide', 4);
