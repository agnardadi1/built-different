/* More texts during a season and more calls in the summer. Text only: nobody recorded these. Same rules as arcs.js. */
(function (root) {
const A = root.ARCS || (typeof require !== 'undefined' ? require('./arcs.js') : null);
const o = (b, s, r, fx, x) => ({ b, s, r, fx: fx || '', ...(x || {}) }), q = (b, s, p, r, fx, r2, fx2, x) => ({ b, s, ch: p, r, fx: fx || '', r2, fx2: fx2 || '', ...(x || {}) });
A.TEXTS.push(
['m-35', 'coach', g => g.b[0] >= 35, 'I took you out with four minutes left and you had {pts}. You\'re welcome. Or I\'m sorry.'],
['m-30b', 'agent', g => g.b[0] >= 30, '{pts}. Three teams I know of had somebody in the building tonight.'],
['m-30c', 'pat', g => g.b[0] >= 30, '{pts} points in those shoes. We\'re not changing the shoes.'],
['m-30d', 'press', g => g.b[0] >= 30, 'I had a different story written. I threw it out in the third quarter.'],
['m-25r', 'rival', g => g.b[0] >= 32, 'My coach made us watch your {pts} at practice today. Thanks for that.'],
['m-td', 'mate', g => g.dbl >= 3, 'You needed one more rebound and I had it in my hands. You owe me.'],
['m-td2', 'mom', g => g.dbl >= 3, 'The man on TV said triple-double. I said I know, I can count.'],
['m-reb', 'pat', g => g.b[1] >= 14, '{reb} rebounds. You should see your arms. Come in early, I\'ll put something on that.'],
['m-ast', 'coach', g => g.b[2] >= 11, '{ast} assists. Watch the film. Look how happy everybody is.'],
['m-ast2', 'mom', g => g.b[2] >= 11, 'You shared! I always said you were good at sharing.'],
['m-blk', 'mate', g => g.b[4] >= 4, 'I let that guy go past me on purpose. I knew you were there.'],
['m-stl', 'mate', g => g.b[3] >= 4, 'Four steals. That point guard is going to dream about you.'],
['m-dd', 'coach', g => g.dbl === 2 && g.w && g.b[0] >= 20, 'That\'s a grown man\'s game. No comments. That\'s rare from me.'],
['m-low', 'agent', g => g.m >= 24 && g.b[0] >= 0 && g.b[0] <= 6, 'Bad night. It happens to people I\'ve made very rich.'],
['m-low2', 'coach', g => g.m >= 24 && g.b[0] >= 0 && g.b[0] <= 6, 'Forget tonight. I mean it. I already did.'],
['m-ot', 'mate', g => g.w && g.mg <= 3, 'I can\'t sleep after games like that. You up?'],
['m-close', 'mom', g => g.w && g.mg <= 3, 'I watched the last minute from the kitchen. I could not be in the same room as the television.'],
['m-closel', 'mate', g => !g.w && g.mg <= 3, 'I keep playing the last thirty seconds in my head. I\'m wide open in all of them.'],
['m-closel2', 'agent', g => !g.w && g.mg <= 3, 'You lost by a hair. The hair belongs to the referee.'],
['m-big', 'coach', g => g.w && g.mg >= 22, 'Nobody over thirty minutes tonight. That\'s my favorite kind of game.'],
['m-bigl', 'pat', g => !g.w && g.mg >= 24, 'I packed the bus at halftime. Don\'t tell Coach.'],
['m-w4', 'pat', g => g.win === 4, 'Four in a row. I haven\'t washed my lucky hat, so stay back.'],
['m-w6', 'mom', g => g.win === 6, 'Six! I told the whole bakery. They want tickets.'],
['m-w10', 'press', g => g.win === 10, 'Ten straight. I\'ve run out of ways to say you won.'],
['m-l4', 'coach', g => g.lose === 4, 'Practice at nine. No music.'],
['m-l6', 'pat', g => g.lose === 6, 'Bought everybody donuts. It won\'t help. They\'re good, though.'],
['m-l8', 'agent', g => g.lose === 8, 'I\'m not looking at the standings anymore. I\'m looking at the sun. It\'s better.'],
['m-back2', 'coach', g => g.backs, 'Good to have you back. You were half a step late on everything. That\'s normal.'],
['m-back3', 'mom', g => g.backs, 'You looked fine out there. You held your side twice. I saw it.'],
['m-hurt3', 'agent', g => g.hurt, 'I talked to the doctor. Then I talked to a better doctor. Rest.'],
['m-hurt4', 'coach', g => g.hurt, 'Don\'t hurry back for me. Okay, hurry a little.'],
['m-xmas', 'mom', g => g.day === 30, 'You\'re on TV on Christmas. I set a plate for you anyway.'],
['m-ny', 'mate', g => g.day === 33, 'Happy new year. My resolution is to pass you the ball less. Kidding. Mostly.'],
['m-feb', 'agent', g => g.day === 50, 'The trade deadline is a week away. If I call at three in the morning, pick up.'],
['m-mar', 'pat', g => g.day === 68, 'March. Everybody\'s knees sound like popcorn. Come see me before practice.'],
['m-70', 'coach', g => g.day === 72 && g.seed <= 8, 'I\'ve started watching playoff film. Alone, in the dark. My wife is worried.'],
['m-vet', 'mate', g => g.yr >= 9 && g.day === 24, 'The rookie asked me what you were like when you were young. I said tired.'],
['m-vet2', 'pat', g => g.yr >= 8 && g.day === 40, 'Found a tape of your first season. You used to jump over people. For no reason.'],
['m-vet3', 'mom', g => g.yr >= 7 && g.day === 20, 'I have all your jerseys in one closet now. I need a bigger closet.'],
['m-old', 'coach', g => g.age >= 33 && g.w && g.b[0] >= 22, 'How old are you again? {pts} points. Never mind. Don\'t tell me.'],
['m-old2', 'rival', g => g.age >= 33 && g.day === 44, 'My back hurts. Does your back hurt? Tell me your back hurts.'],
['m-old3', 'press', g => g.age >= 35 && g.day === 28, 'I looked it up. There are nine players in the league older than you. Last year it was twenty.'],
['m-two', 'coach', g => g.yr === 2 && g.day === 12, 'Second year. Now they\'ve all seen your film. Show them a new one.'],
['m-two2', 'mom', g => g.yr === 2 && g.day === 6, 'The neighbor stopped asking what you do for a living.']
);
A.summer.push(
['n-mvp', 'press', c => c.mvp, 9, 'Mr. MVP', ['I voted for you. I\'m allowed to say that now.', 'So what do you do the year after the best year of your life?'], [
  o('A better one', 'You mean it', 'I believed you. I hate that I believed you.', 's3 f1'),
  o('Win the last game', 'That is what is missing', 'That\'s the only answer I would\'ve given too.', 'c1.4'),
  o('Sleep', 'For a month', 'Put that on the trophy.', 'fresh c.4')]],
['n-scar', 'doc', c => c.scar, 12, 'I looked at the new pictures', ['It healed the way it should. That\'s the good news.', 'It won\'t feel like yours for a while. People stop trusting it before it stops working. How do we do this?'], [
  o('Slowly', 'The long way', 'Good. Boring, every day, until Christmas. That\'s how it holds.', 'fresh c.3'),
  o('I need to know if I can still jump', 'Test it', 'Then we test it. If it hurts, we stop. If it doesn\'t, you\'ll cry a little. Everybody does.', 's2'),
  o('Teach me to play on the ground', 'Something new', 'That\'s the smartest thing anybody has said in this room.', 'a5 d.4')]],
['n-missed', 'coach', c => c.missed && !c.scar, 6, 'Forty games in a suit', ['You own nicer suits than me now. I don\'t want to see them next year.', 'What do we change?'], [
  o('My summer', 'Less running, more sleep', 'I\'ll talk to the trainers. They\'ll be thrilled. They\'re never thrilled.', 'fresh'),
  o('My minutes, early on', 'Start slow', 'I can do that. October doesn\'t win anything.', 'm-1.5 t1.4'),
  o('Nothing. It was bad luck', 'It was', 'Maybe. I\'ll buy a rabbit\'s foot. You buy a foam roller.', 's1.5')]],
['n-lost', 'mate', c => c.lostTo && !c.lostFinals && !c.ship, 5, 'I can\'t watch the rest of it', ['It\'s on right now. The {lostTo} are playing, and I turned it off.', 'We were better than them. Were we better than them?'], [
  o('We were', 'You believe it', 'Then next year we show it. Write it down.', 'c1.3 s1'),
  o('No. They were better', 'Honest', 'Yeah. I hate it when you\'re honest. So we get better.', 'd.5 s1.5'),
  o('Turn it on. We should learn', 'Watch it with him', 'Okay. I\'m making popcorn. Angry popcorn.', 'd.7')]],
['n-miss', 'gm', c => c.wins < 41 && c.y > 1 && !c.champ && c.left > 0 && !c.ship, 4, 'I owe you a better team', ['I watched you carry too much this year.', 'I can add one thing this summer. What do you need most?'], [
  o('Somebody who defends', 'You can\'t guard everybody', 'I know a guy. Nobody likes playing against him. Perfect.', 'd.7 c.4'),
  o('Shooters', 'Make them pay for doubling you', 'Shooters. Good. I was hoping you wouldn\'t say center.', 'a7'),
  o('A leader', 'Somebody who has won', 'Done. He\'s old and he\'s loud. You\'ll love him by December.', 'c1.6')]],
['n-newteam', 'coach', c => c.fresh && !c.ship, 8, 'Welcome', ['I\'ve been trying to stop you for years. It\'s nice to have you on this side.', 'Tell me one thing about you that isn\'t on film.'], [
  o('I play better when I\'m trusted', 'Say what you need', 'Then you\'ll have it from day one. Don\'t make me sorry.', 't1.8'),
  o('I hate losing more than I like winning', 'True', 'Oh, good. There are two of us.', 'c.8 d.4'),
  o('I\'m always early', 'Mostly', 'We\'ll see. Practice is at nine. I\'m there at seven.', 'd.4 t.8')]],
['n-half', 'mom', c => c.y === 6 || c.y === 7, 5, 'I found your first contract', ['It was in the drawer with the batteries. You signed it with a purple pen.', 'Does it feel like a long time to you?'], [
  o('Like yesterday', 'Really', 'Yesterday you couldn\'t cook an egg. So yes. Like yesterday.', 'f1 c.6'),
  o('Like a hundred years', 'Some mornings', 'That\'s the knees. Your father had the knees.', 'fresh'),
  o('Keep the pen', 'You never know', 'I kept the pen. I kept everything. I\'m your mother.', 'f1.5')]],
['n-young', 'coach', c => c.age <= 23 && c.y >= 2 && c.y <= 4, 4, 'Next year is different', ['Nobody was ready for you. Now they\'ll all be ready.', 'What do they take away from you first?'], [
  o('My first step', 'Get stronger', 'Right. So have a second one.', 's2.5'),
  o('My shot', 'More work', 'Then shoot when you\'re tired. That\'s when they come.', 's2'),
  o('They won\'t. I\'ll pass', 'Make them pay', 'I was hoping you\'d get there by yourself.', 'a7 c.4')]],
['n-thirty', 'pat', c => c.age === 30, 9, 'Happy birthday', ['Thirty. I got you a cake and a bag of ice.', 'The cake is for tonight. The ice is for the next ten years.'], [
  o('I feel the same', 'You do', 'Sure you do. Stretch anyway. For me.', 's1'),
  o('What changes now?', 'Ask the man who knows', 'You sleep more, you eat better, and you stop dunking in warm-ups. That\'s the secret. It\'s not a good one.', 'fresh t.5'),
  o('I\'ll take the ice now', 'Smart', 'That\'s my kid. Older and wiser.', 'fresh')]],
['n-35', 'agent', c => c.age === 35, 9, 'They keep asking me', ['Every team asks the same thing. "How much does he have left?"', 'What do I tell them?'], [
  o('Enough', 'One word', 'I\'ll say it exactly like that. Low voice. Long pause.', 's2 f1'),
  o('Ask the young guys who guard me', 'Let them answer', 'Oh, that\'s good. I\'m stealing that.', 'f2'),
  o('Less than before. But I know more', 'The truth', 'You know what? That one might get you more money than the lie.', 'a5 c.8 t.6')]],
['n-ringchase', 'mate', c => c.champ && c.rings >= 2, 9, 'Again', ['Again. We did it AGAIN. My kid thinks this happens every summer.', 'Do we get tired of this?'], [
  o('Never', 'Not once', 'Good. Because I already ordered the bigger shelf.', 's1.5 c1'),
  o('Everybody\'s coming for us now', 'They are', 'Let them. I like the noise.', 'd.6 c.8'),
  o('Let\'s keep all these guys', 'Tell the front office', 'I told the GM the same thing. I also cried a bit.', 'c1.8')]],
['n-kids', 'brand', c => c.y >= 3 && c.fans >= 0, 3, 'A court with your name on it!', ['The city wants to paint an old court in your colors!', 'Do you want to come, or do you want us to send a very big photo of you?'], [
  o('I\'ll be there all day', 'Bring a marker', 'Four hundred kids! You lost to eleven of them! On purpose! Right?', 'f3'),
  o('Pay for ten more courts', 'Out of your own pocket', 'TEN! I have to sit down. The mayor has to sit down.', 'f4 $-400'),
  o('Send the photo', 'You need the rest', 'It\'s four meters tall. It\'s a little scary.', 'fresh')]],
['n-camp', 'rival', c => c.y >= 2 && c.rival && c.left > 0, 3, 'Two weeks in August', ['There\'s a gym near my house. No cameras, no phones, no coaches.', 'You bring your best stuff, I bring mine. Or are you busy?'], [
  o('I\'m in', 'Every morning at six', 'Good. I\'m going to foul you so much.', 's2.5 d.4'),
  o('You just want to see my new move', 'You know him', 'I want to see ALL your new moves. That\'s the plan. Damn it.', 's1.5 f1'),
  o('My body needs August', 'Rest', 'Old man. Fine. I\'ll tell everybody you were scared.', 'fresh')]],
['n-film', 'coach', c => c.y >= 2, 2, 'I made you a video', ['Forty clips. All the shots you shouldn\'t have taken.', 'Then I made one with all the ones you should have. It\'s longer. Which one do you want?'], [
  o('The bad ones', 'You learn more', 'I knew you\'d say that. Clip nine is terrible.', 'd.3 s2'),
  o('The good ones', 'You need that too', 'It has music. Don\'t tell the others.', 's2.5'),
  o('The ones where I should have passed', 'Is there one?', 'There is now. Give me an hour. I\'m so happy.', 'a7')]]
);
/* calls that come more than once in a career, in other words. The first version is the recorded one, in arcs-career.js */
A.VAR = {
  's-flag': [
    ['They want you again', ['Your country called. It\'s six weeks this summer.|{natl}', 'Every coach you have ever had is hoping you say no.']],
    ['Six weeks, one jersey', ['The list came out this morning, and you\'re on it.|{natl}', 'So is it yes, or is it the couch?']],
    ['There\'s a plane on Monday', ['The team meets on Monday, with or without you.|{natl}', 'People at home are asking me. What do I write?']],
    ['The other uniform', ['You looked good in it last time. They noticed too.|{natl}', 'It costs you the summer. Do you go?']],
    ['They saved your number', ['Nobody else asked for it. They kept it for you.|{natl}', 'Your body gets a vote as well. What does it say?']],
    ['Before you book a vacation', ['Don\'t. Or do. That\'s why I\'m calling.|{natl}', 'They want an answer tonight.']],
    ['One more summer?', ['The coach told me he builds the team around you, or he builds it around nobody.|{natl}', 'No pressure. That was a joke. It\'s a lot of pressure.']]
  ],
  's-ext': [
    ['There\'s a paper on my desk', ['They want to keep you, and they want to do it before anybody else can call.', 'Sign, squeeze them, or wait a year?']],
    ['They called before breakfast', ['A front office that calls before breakfast is a nervous front office.', 'They want to extend you. How do we play it?']]
  ],
  's-number': [
    ['They stopped the presses for you', ['You went past a big one this year.|{mile} career points', 'How many people have ever done that? I counted. It didn\'t take long.']],
    ['Another round one', ['I have a list of these on my wall. I just crossed one off.|{mile} career points', 'Do you even notice them anymore?']],
    ['Look at that number', ['Say it out loud once. It sounds fake.|{mile} career points', 'What does it feel like?']]
  ]
};
if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
