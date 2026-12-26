/* The people who call, what they say, and the promises they hold you to.
   o(button, small print, reply, effects, {p: promise}) one outcome
   q(button, small print, chance, good reply, effects, bad reply, effects) a gamble
   n(button, small print, what they say back, [answers]) they push back first
   Effects use the same words as calls.js. Words in {braces} are filled in from your season. */
(function (root) {
const o = (b, s, r, fx, x) => ({ b, s, r, fx: fx || '', ...(x || {}) });
const q = (b, s, p, r, fx, r2, fx2, x) => ({ b, s, ch: p, r, fx: fx || '', r2, fx2: fx2 || '', ...(x || {}) });
const n = (b, s, say, opts) => ({ b, s, say, opts });

/* face: 0 cool, 1 fierce, 2 happy, 3 chill, 4 game face. pitch: how the voice sounds when there is no recording */
const PEOPLE = {
  agent: { name: 'Dana Reyes', role: 'Your agent', bg: '#f47b2a', pitch: 1.15, look: { skin: '#c4855a', hair: 10, hc: '#3a2416', beard: 0, face: 0, eyes: '#5a3216', ear: 2, w: 1, top: 'blazer' } },
  coach: { role: 'Head coach', pitch: .62, look: { skin: '#dca57c', hair: 11, hc: '#9a9a9e', beard: 4, face: 0, eyes: '#3f78b5', top: 'polo' } },
  doc: { role: 'Team doctor', bg: '#dfeae8', pitch: 1, look: { skin: '#dca57c', hair: 10, hc: '#3a2416', beard: 0, face: 0, eyes: '#4d7a43' } },
  gm: { role: 'General manager', bg: '#1f3a5f', pitch: .78, look: { skin: '#6b4029', hair: 1, hc: '#17120f', beard: 0, face: 0, eyes: '#1d1410', glass: 3, top: 'suit' } },
  mate: { role: 'Teammate', pitch: .95, look: { hair: 5, face: 3, band: 1, ear: 1 } },
  mom: { name: 'Mom', role: 'Your mother', bg: '#c8325b', pitch: 1.4, look: { hair: 12, hc: '#17120f', beard: 0, face: 2, ear: 2, w: 1, top: 'blouse' } },
  press: { name: 'Marcus Webb', role: 'Beat reporter', bg: '#ffc72c', pitch: 1.05, look: { skin: '#9a5f3c', hair: 8, hc: '#17120f', beard: 3, face: 0, eyes: '#5a3216', glass: 3, top: 'polo' } },
  brand: { name: 'Chase Lindqvist', role: 'Shoe company', bg: '#00857c', pitch: 1.25, look: { skin: '#f0c3a0', hair: 11, hc: '#d9b26a', beard: 0, face: 2, eyes: '#3f78b5', top: 'suit' } },
  pat: { name: 'Big Pat', role: 'Equipment manager', bg: '#3d6b35', pitch: .5, look: { skin: '#f0c3a0', hair: 0, beard: 2, hc: '#a5522b', face: 3, eyes: '#4d7a43', top: 'polo' } },
  rival: { role: 'Fellow rookie', bg: '#141414', pitch: 1, look: { skin: '#9a5f3c', hair: 7, hc: '#e23c6d', beard: 5, face: 1, eyes: '#8a5a22', ear: 1, chain: 1 } }
};
const any = () => true;

/* id, who calls, which part of the season (0 early, 1 middle, 2 late), only if, title, lines, answers */
const A = [
/* ---- the coach ---- */
['c-defend', 'coach', '01', c => c.m >= 14, 'One thing', ['I\'ve got one question for you, rook, and I don\'t want a speech.', 'Can I trust you to guard somebody?'], [
  o('You have my word', 'He will check', 'Good. I write these things down. We\'ll talk again.', 'd.5 t1', { p: 'defend' }),
  n('Can I trust you to play me?', 'Turn it around', 'Ha. You\'ve got some nerve. Go on then, make your case.', [
    o('I win you the fourth quarter', 'Say it like you mean it', 'Then I want to see it. Every fourth quarter. I\'m holding you to it.', 'm2.5 t.5', { p: 'defend' }),
    q('Look at your bench', 'Risky', .4, 'I looked. You\'re not wrong. Don\'t tell them I said that.', 'm3.5', 'Those are your teammates. Sit with them tonight.', 'm-3 t-2')]),
  o('I\'m more of a scorer', 'Honest', 'At least you know it. So do the guys you\'re guarding.', 's4 t-1')]],
['c-pass', 'coach', '01', c => c.m >= 22, 'Watch the film with me', ['Come look at this. Four times in one quarter, a man is standing wide open.', 'You see him?'], [
  o('I see him. I\'ll find him', 'He will count assists', 'That\'s all I wanted to hear. I\'m counting from tomorrow.', 'a8 t1', { p: 'pass' }),
  o('I saw him and I liked my shot', 'The truth', 'Did you make it? Don\'t answer. I know the answer.', 's4 t-1 c-.3'),
  n('Who, him?', 'Look at the tape again', 'He shoots forty percent from there. You shoot whatever it is you shoot.', [
    o('Fine. He gets the next one', 'Swallow it', 'Thank you. He\'ll love you for it, and he pays for dinner.', 'a6 c.7'),
    q('Bet you I shoot better', 'After practice, ten each', .5, 'You won by one. He shook your hand. I still want the pass.', 's5 t1', 'Nine to four. Pass him the ball.', 'a6 f1')])]],
['c-late', 'coach', '0', any, 'It\'s six in the morning', ['I\'m at the gym. The lights are on. You\'re not here.', 'Nobody said you had to be. I\'m just telling you what I see.'], [
  o('Give me ten minutes', 'Shoes, car, go', 'You made it in eight. We shot until the others came in.', 's5 t2'),
  o('Coach, it\'s a day off', 'It really is', 'It is. Enjoy it. I\'ll be here with the other kid.', 'rest t-1'),
  n('How long have you been there?', 'Now you\'re curious', 'Since five. Thirty one years. My wife thinks I have a second family.', [
    o('I\'ll bring the coffee', 'Tomorrow, and the day after', 'Black. And don\'t talk before the second cup.', 't2 d.3'),
    o('Go home, coach', 'Somebody has to say it', 'You know, nobody ever says that. I might.', 't1 c.4')])]],
['c-bench', 'coach', '01', c => c.m >= 16 && c.trust <= 0, 'You\'re not starting tomorrow', ['I\'m telling you myself so you don\'t read it somewhere.', 'It\'s not a punishment. It\'s a bit of a punishment.'], [
  o('I\'ll be ready when you call me', 'Take it well', 'That\'s the right answer. It\'ll be one game if you mean it.', 't2 m1'),
  q('Tell me why', 'You deserve a reason', .6, 'Fair question. Closeouts, and body language. Fix one and I\'ll forget the other.', 'd.4 t1', 'If you have to ask, make it two games.', 'm-2.5'),
  q('Then trade me', 'You did not think this through', .15, 'Ha! All right. All right. You\'ve got some nerve. You start tomorrow.', 'm2 t1', 'I\'ll pass that on.', 'm-3 t-3 f-1')]],
['c-trustfall', 'coach', '12', c => c.trust >= 1.8 && c.m >= 20, 'I don\'t say this often', ['In fact I don\'t say it at all, so don\'t make it weird.', 'You\'re the one I\'d go to war with.'], [
  o('I learned it from you', 'Make it weird', 'Goodbye.', 't1 c.8 s3'),
  o('Then run the last play for me', 'Strike now', 'It\'s already drawn up. It has your name on it.', 's7 f2'),
  o('Tell the others that too', 'Share it', 'I called three of them after you. They play like it now.', 'c1.6')]],
['c-lie', 'coach', '12', c => c.trust <= -1.4, 'We need to clear the air', ['You and me, we\'re not working. Everybody in that room can feel it.', 'So say it. Whatever it is. Nothing leaves this call.'], [
  o('I don\'t think you believe in me', 'Say the real thing', 'I didn\'t. Then I kept waking up at night thinking about your footwork. Start over?', 't4 m1.5'),
  o('I haven\'t been easy', 'Own your half', 'No. Neither have I. Let\'s be difficult together.', 't3 c.5'),
  n('There\'s nothing to say', 'Shut the door', 'That\'s a shame. I\'ve had this talk with eleven players. Nine of them stayed in the league.', [
    o('Which nine?', 'Open it again', 'The ones who asked that. Come by my office.', 't2 d.3'),
    o('Then I\'ll be the tenth', 'Your way', 'We\'ll see. I hope so. Really.', 's5 t-1')])]],
['c-hurt', 'coach', '12', c => !c.inj && c.m >= 24, 'Big one tomorrow', ['The trainer told me about your back. I\'m not supposed to know.', 'So I\'m not asking as your coach. How bad is it?'], [
  o('It\'s bad. I need two games', 'Tell him the truth', 'Then you\'ve got two games. I\'ll say it\'s the flu.', 'out2 t1 fresh'),
  o('I\'m playing', 'End of discussion', 'I knew you\'d say that. I hate that I\'m glad.', 't2 risk f1'),
  o('Play me less, don\'t sit me', 'Meet in the middle', 'Eighteen minutes. If I see you holding it, you\'re done.', 'm-2 t1')]],
['c-kid', 'coach', '2', c => c.m >= 18, 'Favor to ask', ['There\'s a second-year kid at the end of the bench. Good kid. Losing his confidence.', 'He listens to you. Lord knows why.'], [
  o('I\'ll work with him', 'Before every practice', 'He scored nine last night and looked at you before he looked at me.', 'c1.3 t1'),
  o('What do I tell him?', 'Ask for the secret', 'Tell him he\'s allowed to miss. Took me twenty years to learn that one.', 'c.8 s3'),
  o('I\'ve got my own problems', 'You do', 'Don\'t we all. All right. I\'ll do it.', 's2 t-1')]],
/* ---- general manager ---- */
['g-win', 'gm', '01', c => c.m >= 20 && c.pct < .62, 'Between you and me', ['I\'ve got a decision to make about this group, and I\'m running out of time to make it.', 'Can you win with these guys?'], [
  o('Give us until I call back', 'You are putting your name on it', 'Then I\'ll wait. Win more than you lose from here and nobody gets moved.', 'c.8', { p: 'win' }),
  n('What are you thinking of doing?', 'Get him talking', 'There\'s a veteran who can really play. It costs me two of your friends.', [
    o('Do it', 'This is a business', 'Done. The room is quieter now, and better.', 'd.4 s3 c-.8'),
    o('Leave the room alone', 'They\'re my guys', 'All right. They\'ll never know how close it was. You will.', 'c1.4')]),
  o('That\'s your job, not mine', 'Stay out of it', 'Fair. It is. I was hoping it wasn\'t.', 's2')]],
['g-promise', 'gm', '0', c => c.pick && c.pick <= 14, 'Everyone said we reached for you', ['I had six people in the room on draft night. Five of them wanted somebody else.', 'I still think I\'m right. What do you think?'], [
  o('You\'re right, and I\'ll prove it', 'Make it public', 'I\'ll put that quote on the wall. Facing the other five.', 's6 f1'),
  o('Who were the five?', 'You want names', 'I can\'t tell you. One of them drives a green car.', 's4 c.3'),
  o('Too early to know', 'Calm', 'That\'s exactly why I picked you.', 't1 d.2')]],
['g-extension', 'gm', '2', c => c.ovr >= 78 && c.m >= 26, 'Thinking about next year', ['I\'m not allowed to talk numbers yet, so here\'s a feeling instead.', 'We\'d like you to be the face of this place.'], [
  o('Then build around me', 'Bring me shooters', 'I\'ve got a list. Your name is at the top and there are arrows.', 's5 f2'),
  o('Then build around us', 'The whole group', 'I told the owner you said that. He got a bit emotional.', 'c1.3 f1'),
  o('I\'d like to see April first', 'No promises', 'Smart. Annoying, but smart.', 'd.3')]],
['g-cap', 'gm', '1', c => c.m < 22, 'Your name came up', ['A team called this morning. I didn\'t say yes. I also didn\'t hang up.', 'Give me a reason.'], [
  q('Watch tomorrow\'s game', 'Bet on yourself', .55, 'I watched. I called them back and hung up properly.', 'm2.5 s4', 'I watched. Let\'s say I\'m still thinking.', 't-1 s-2'),
  o('I love it here', 'Mean it', 'That shouldn\'t matter in my job. It does a little.', 'c.6 f1'),
  o('If it helps me play, do it', 'Cold, but fair', 'I respect that. It didn\'t happen in the end. Coach heard, though.', 'm2 t-1')]],
/* ---- teammate ---- */
['m-ball', 'mate', '01', c => c.m >= 22, 'Yo. You up?', ['I went back and watched it. I was open. Like, embarrassingly open.', 'I\'m not mad. I\'m just calling you at midnight about it.'], [
  o('My bad. I\'ve got you', 'He will remember', 'That\'s all I needed. I\'m going to sleep like a baby.', 'c.8 a6', { p: 'feed' }),
  n('Were you though?', 'Were you?', 'Bro. I had time to wave. I waved. There\'s a picture of me waving.', [
    o('Send me the picture', 'You need to see it', 'It\'s your lock screen now. The whole team has it as theirs too.', 'c1.3'),
    o('Next time, yell', 'Practical', 'You\'ll hear me from the parking lot.', 'a7 c.4')]),
  o('Go to sleep', 'It\'s midnight', 'Cold. Cold!', 'c-.4 s2')]],
['m-bet', 'mate', '01', c => c.m >= 16, 'I\'ve got a bet for you', ['Double-double before we talk again. Points and whatever you like.', 'Loser wears the other guy\'s jersey to the airport.'], [
  o('Bet', 'Clock starts now', 'Already ironing it for you. It says my name really big.', 'r5 c.4', { p: 'dd' }),
  o('Make it a triple', 'You\'re feeling yourself', 'Oh you\'re sick. Fine. I\'ll settle for the double, I\'m not a monster.', 'f1 r5 a5', { p: 'dd' }),
  o('I don\'t gamble', 'Very mature', 'You\'re so boring. I respect it. You\'re so boring.', 'c.2')]],
['m-home', 'mate', '0', any, 'Weird question', ['What are you doing tonight? My kids want to meet you.', 'I told them you\'re cool. Please don\'t make me a liar.'], [
  o('What time\'s dinner?', 'Go', 'You lost at every game they own. They want you back on Sunday.', 'c1.2 s2'),
  o('Can I bring something?', 'Your mother raised you right', 'You brought a cake the size of a tire. You are their favorite player now. I\'m third.', 'c1.4 $-1'),
  o('Tonight\'s bad, man', 'You\'re tired', 'No worries. They made you a drawing. I\'ll put it in your locker.', 'c.2 s2')]],
['m-secret', 'mate', '12', any, 'Don\'t tell anyone', ['My shoulder\'s gone. Been gone for a month. If they find out they shut me down.', 'You\'re the only one I\'ve told.'], [
  n('You have to tell the trainers', 'You care about him', 'I know. I know I do. Will you come with me?', [
    o('Yeah. Now', 'Shoes on', 'They fixed me in ten days. I\'m telling everyone you saved my career.', 'c1.6 t1'),
    o('You\'ve got this', 'He\'s a big boy', 'I went. It took me three days longer than it should have.', 'c.8')]),
  q('Your secret\'s safe', 'Loyal', .45, 'I got through it. I\'d walk through a wall for you now.', 'c1.5', 'It went in the third quarter. Coach asked who knew.', 'c-.8 t-2'),
  o('I can\'t carry this one', 'Honest', 'No. That\'s fair. I shouldn\'t have put it on you.', 't1 c-.3')]],
['m-party', 'mate', '01', any, 'We\'re going out', ['Everybody\'s here. Even the quiet one. Game\'s not until seven tomorrow.', 'You coming or are you being responsible again?'], [
  q('On my way', 'What could happen', .5, 'Best night of the year. You played on two hours\' sleep and loved everyone.', 'c1.6', 'There\'s a video. You\'re singing. Coach has seen it.', 'c1 t-2 s-2'),
  o('One hour', 'Set an alarm', 'You left after an hour and ten. That\'s discipline.', 'c.8'),
  o('Being responsible again', 'Good night', 'We toasted to you. You were asleep.', 's4 t1')]],
['m-thanks', 'mate', '2', c => c.chem > 1, 'Just wanted to say', ['I\'ve been on five teams. I don\'t really do phone calls like this.', 'This is the most fun I\'ve had playing ball since high school.'], [
  o('Same, man', 'Leave it there', 'All right. That\'s enough of that. See you tomorrow.', 'c1.3'),
  o('Then let\'s not end it early', 'April is coming', 'Now you\'ve got me doing push-ups at eleven at night.', 'c.9 d.3'),
  o('Are you crying?', 'He is', 'No. Allergies. In the snow.', 'c1 f1')]],
/* ---- mom ---- */
['f-birthday', 'mom', '01', c => c.ppg >= 6, 'It\'s your mother', ['My birthday is coming up. I don\'t want anything. I never want anything.', 'But if you had a really big game one night, I wouldn\'t be upset about it.|{goal} points would do it'], [
  o('Consider it done', 'You just promised your mother', 'I\'ve already told the whole street. So.', 's3', { p: 'momgoal' }),
  o('How about flowers?', 'Safer', 'Flowers are nice. A big game is also nice. I\'m just saying.|{goal} points', 'f1', { p: 'momgoal' }),
  o('Mom, there are defenders', 'She needs to know', 'I raised three of you on one salary. Don\'t talk to me about defenders.', 's4')]],
['f-eat', 'mom', '012', any, 'Are you eating?', ['I saw you on the television. You look like a coat hanger.', 'What did you have today? And don\'t say cereal.'], [
  q('Chicken and rice', 'Is that true?', .5, 'I believe you. Barely. There\'s a box of food on the way.', 's3 c.2', 'I called Big Pat. Big Pat told me about the cereal.', 'f1 c.2'),
  o('Cereal', 'You can\'t lie to her', 'Thank you for being honest. I\'m on a plane. Buy onions.', 's5 d.2'),
  o('Can you teach me that stew?', 'You miss it', 'I\'ll stay on the phone. Two hours, low heat. Yours will be almost right.', 's4 c.4')]],
['f-dad', 'mom', '12', any, 'I found something', ['I was cleaning and I found your first ball. The little one. It\'s flat.', 'You used to sleep with it. Do you remember that?'], [
  o('Send it to me', 'For the locker', 'Put it on the top shelf. Nobody will ask, and everybody will notice.', 's5 c.4'),
  o('Keep it safe for me', 'It belongs there', 'It\'s next to your picture. The one with no teeth.', 's3 f1'),
  o('I don\'t remember', 'You do', 'Yes you do.', 's4')]],
['f-proud', 'mom', '2', any, 'No reason', ['I\'m not calling about anything. Your aunt says I should tell you things more.', 'So. I\'m proud of you. That\'s it. How\'s the weather?'], [
  o('I love you too', 'Just say it', 'Well. Good. Wear a hat.', 's5 c.3'),
  o('It\'s cold', 'Keep it together', 'I knew it. Wear a hat.', 's4'),
  n('Did something happen?', 'You\'re worried', 'No! Can\'t a mother call? Your aunt was right, this is awkward.', [
    o('Call me tomorrow too', 'Every day, if you like', 'She did. And the day after. You\'re playing lighter.', 's6'),
    o('Thanks, Mom', 'That\'s enough', 'Good. Eat something.', 's4')])]],
/* ---- the reporter ---- */
['r-playoffs', 'press', '1', c => c.seed >= 4 && c.seed <= 12, 'On the record', ['Quick one. I\'m writing about the playoff race.|{rec} in the {conf}', 'Is this a playoff team?'], [
  o('Write it down. We\'re in', 'It will be a headline', 'It\'s the back page tomorrow. Your name, that sentence, nothing else.', 'f3 c.5', { p: 'playoffs' }),
  o('Ask me in April', 'He will', 'I will. I\'ve set a reminder and everything.', 'f1'),
  n('What do you think?', 'Turn it around', 'Me? Honestly? I think it depends on you. That\'s off the record.', [
    o('Put that on the record', 'Pressure is a privilege', 'It ran as the headline. No pressure.', 'f3 s4', { p: 'playoffs' }),
    o('Then I\'d better go practice', 'Good exit', 'Best quote I got all week, and you hung up.', 's4 t1')])]],
['r-coach', 'press', '01', c => c.trust < 1, 'Off the record', ['People tell me you and the coach don\'t talk much.', 'You can say anything. I won\'t use your name.'], [
  q('Say what you really think', 'He said no names', .3, 'The story ran and nobody guessed. The coach started talking to you more. Funny.', 't2 m1', 'I didn\'t use your name. I wrote "a rookie on the team". There is one rookie on the team.', 't-3 f1'),
  o('We talk every day', 'Is that so', 'Okay. If you say so. He says so too, for what it\'s worth.', 't1'),
  o('Talk to him about it, not me', 'Straight', 'I did. He said the same thing. You two are more alike than you think.', 't2')]],
['r-profile', 'press', '012', c => c.m >= 14, 'I\'m writing your profile', ['Three thousand words. I\'ve talked to your old coach, your neighbor and a dentist.', 'What should people know that they don\'t?'], [
  o('I get nervous every night', 'Nobody knows that', 'It was the most shared thing I\'ve ever written. Kids wrote to me about it.', 'f6'),
  o('Every part of me is borrowed', 'Technically true', 'That\'s the title now. "Every Part of Me Is Borrowed." I should pay you.', 'f5'),
  o('Ask my mother', 'Dangerous', 'I did. She talked for two hours. I have so many pictures of you in a bathtub.', 'f5 c.3')]],
['r-wrong', 'press', '12', c => c.fans > 1, 'I owe you something', ['I wrote in October that you\'d be out of the league in two years.', 'I\'m not calling to apologize. Okay, I\'m calling to apologize.'], [
  o('I had it on my wall', 'It helped', 'I know. I heard. I\'m taking partial credit.', 's5 f1'),
  o('Write it again', 'You liked being angry', 'You\'re a strange person. Fine. You\'re terrible. How\'s that?', 's7'),
  o('We\'re good', 'No grudges', 'I\'ll be fair to you from now on. That\'s worth more than nice.', 'f3')]],
/* ---- shoes ---- */
['b-bonus', 'brand', '01', c => c.m >= 18 && c.ppg >= 8, 'Chase here! Love the energy', ['So! The team loves you. The numbers team wants to love you.', 'Hit my number from now until we talk again, and there\'s two hundred grand in it.|{up} points a game'], [
  o('Deal', 'Points equal money', 'Iconic. I\'m high-fiving my screen right now.', 's4 c-.3', { p: 'ppg' }),
  n('Make it three hundred', 'He has a budget', 'Ooh. Okay. I\'d have to call Oregon. I\'d have to call Oregon and cry.', [
    q('Call Oregon', 'And cry', .5, 'I cried. They said yes. Hit the number and it\'s three hundred.|{up} points a game', 's4', 'I cried. They said two hundred, and also asked if I\'m okay.', 's4', { p: 'ppg', more: 100 }),
    o('Two hundred\'s fine', 'Let him live', 'You\'re a good person. Hit the number. Go be loud.|{up} points a game', 's4 c.2', { p: 'ppg' })]),
  o('I don\'t play for bonuses', 'Good for you', 'That\'s so authentic. Can we use that? We\'re going to use that.', 'f4')]],
['b-ugly', 'brand', '012', any, 'The color story', ['Your shoe is here and I need you to be open-minded.', 'It\'s mustard. It\'s mustard and there\'s a zipper.'], [
  o('Wear them once', 'Get it over with', 'You scored a lot in mustard. They sold out. I\'m sorry and congratulations.', '$120 f4'),
  o('No zipper', 'You have limits', 'The designer needed a minute. No zipper. It\'s actually good now.', '$60 f2'),
  o('Absolutely not', 'It is mustard', 'I told them you\'d say that. We\'ll do black. Everyone does black.', 's3')]],
['b-kids', 'brand', '12', c => c.m >= 14, 'Slightly different call', ['We made too many. Ten thousand pairs too many.', 'I can burn them, sell them cheap, or put your name on something nice.'], [
  o('Give them all away', 'Every single pair', 'You handed out the first six hundred yourself. Your hands were blue.', 'f7 c.4'),
  o('Sell them cheap', 'Everyone wins', 'Lines around the block. You made a little, they saved a lot.', '$90 f3'),
  o('Half and half', 'Balanced', 'Five thousand kids and a nice check. Oregon loves you.', '$50 f5')]],
/* ---- Big Pat ---- */
['p-loan', 'pat', '01', any, 'It\'s Pat', ['I need forty thousand dollars and I can\'t tell you why.', 'You\'d get it back.'], [
  o('Okay', 'No questions', 'You\'re a good kid. Forget we spoke.', '$-40 c.4', { p: 'pat' }),
  n('Pat, why?', 'One question', 'It\'s a boat. It\'s a boat, all right? It\'s a very good boat.', [
    o('Buy the boat', 'Life is short', 'I\'m naming it after you. You can\'t stop me.', '$-40 c.5', { p: 'pat' }),
    o('You don\'t need a boat', 'He does not', 'Nobody needs a boat. That\'s the point of a boat.', 'c-.2')]),
  o('I can\'t do that one', 'Kindly', 'No problem. I\'ll ask the center.', '')]],
['p-shoes', 'pat', '012', any, 'Your left shoe', ['You go through a left shoe every four games. The right one\'s brand new.', 'You\'re landing wrong. I\'ve been doing this since before you were born.'], [
  o('Show me', 'He knows things', 'I put a bit of tape on the floor. Land there, and your knee will stop talking.', 'fresh s3'),
  o('Tell the trainers', 'Proper channels', 'I told them. They\'d missed it. They bought me a chair.', 'fresh c.3'),
  o('Just give me two left shoes', 'Solved', 'I\'ll do it. Every four games. I\'m going to sigh when I do it.', 'risk c.2')]],
/* ---- the other rookie ---- */
['x-talk', 'rival', '0', c => c.rival && c.m >= 18, 'You know who this is', ['They\'ve got us both on the same list. I don\'t like sharing.', 'By the next time I call, I\'ll be averaging more than you.'], [
  o('No you won\'t', 'Game on', 'We\'ll see. I\'m saving this call.', 's5 f1', { p: 'rival' }),
  o('How did you get this number?', 'Fair question', 'Your mother gave it to me. She\'s lovely. Anyway, watch your back.', 's4 f2', { p: 'rival' }),
  o('Good luck, man', 'Kill him with kindness', '... Thanks. You too. No, wait.', 'c.3 f2')]],
['x-dinner', 'rival', '12', c => c.rival, 'Truce', ['I\'m in your city. I don\'t know anyone here and the hotel food is grey.', 'You hungry?'], [
  o('I know a place', 'Take him', 'We closed the place. I told you how I guard you, and you told me nothing.', 'd.4 s3'),
  o('Eat alone, enemy', 'He\'ll laugh', 'Ha. I\'m still getting thirty on you.', 's6 f2'),
  o('Bring the whole team', 'Both teams', 'Twenty six people, one bill, nobody knows who paid.', 'c1.1 $-6')]]
];

/* ---- when a promise comes due: did you keep it? ---- */
const YES = 2, NO = 1;
const BACK = {
  defend: { from: 'coach', ok: c => c.now.stk >= c.was.stk * .98, title: 'You gave me your word', what: 'You told your coach he could trust you to guard somebody.',
    y: [['Remember what you told me? I went back and watched every game since.', 'You did it. You actually did it.'], [
      o('Told you', 'Enjoy it', 'You did. Your minutes just went up. Don\'t let it go to your head.', 'm3 t2'),
      o('I had help', 'Credit the others', 'I know. That\'s the part I liked.', 'c1 t2'),
      o('Who\'s next?', 'Hungry', 'Best scorer in the league, Friday. Sleep well.', 'd.6 t1')]],
    n: [['You looked me in the eye and gave me your word.', 'I\'ve got the film here. You want to watch it with me, or should I just say it?'], [
      o('Say it', 'Take it', 'You guarded when you felt like it. I needed it when you didn\'t. Now we both know.', 't-1 d.4'),
      o('Give me the hardest guy tomorrow', 'Earn it back', 'I almost said no. All right. Tomorrow. Last time I ask.', 'd.7 m-1'),
      q('My numbers are good', 'Argue', .25, 'I checked. You had a point. I hate that.', 't1', 'I didn\'t ask you for numbers.', 'm-3 t-2')]] },
  pass: { from: 'coach', ok: c => c.now.ast >= c.was.ast * 1.0, title: 'I\'ve been counting', what: 'You told your coach you would find the open man.',
    y: [['You\'re passing more since we sat down with that film.|{nowast} assists a night', 'You know what the guys in the corner are doing? Smiling. It\'s unsettling.'], [
      o('It\'s more fun this way', 'It is', 'It took me until I was forty to figure that out.', 'c1.2 t1'),
      o('So do I get the ball more?', 'Fair trade', 'You get the ball all the time now. You earned it by giving it up.', 'm2.5 s4')]],
    n: [['I looked up your assists from before we talked, and after.|{wasast} a night then, {nowast} now', 'So it went down. After you promised me it would go up.'], [
      o('They\'re missing the shots', 'Blame the corner', 'Some of them, sure. Some of them never got one.', 'c-.6 t-1'),
      o('I\'ll fix it', 'Again', 'That\'s the second time you\'ve said it. I don\'t do a third.', 'a10 t-.5')]] },
  win: { from: 'gm', ok: c => c.now.w > c.now.l, title: 'You asked for time', what: 'You asked the GM to keep the group together.',
    y: [['You asked me to wait. So I waited.|{noww}–{nowl} since', 'I\'ve had two trades on my desk for weeks. I just threw them away.'], [
      o('Tell the guys that', 'They should know', 'I did. It was very quiet, and then it was very loud.', 'c1.8'),
      o('Thanks for trusting me', 'He took a risk', 'Thank me in June.', 'c1 f1')]],
    n: [['You asked me to wait. So I waited.|{noww}–{nowl} since', 'I have to do something now. I wanted you to hear it from me.'], [
      o('Do what you have to', 'You had your chance', 'I\'m moving a veteran tomorrow. We\'ll be younger, faster and a little sad.', 'c-1 s5'),
      q('One more week', 'Please', .35, 'One week. Win some games and I tear up the paper.', 'c1.5 t1', 'I gave you more than a week already.', 'c-1.2')]] },
  feed: { from: 'mate', ok: c => c.now.ast >= c.was.ast * .98, title: 'It\'s midnight again', what: 'You told your teammate you would find him.',
    y: [['I just want you to know I was open tonight and the ball was already there.', 'It was like a magic trick. I almost forgot to shoot.'], [
      o('I heard you from the parking lot', 'He was loud', 'I\'ve lost my voice. Worth it.', 'c1.3 a4'),
      o('Good night', 'It is midnight', 'Good night, beautiful passer of the ball.', 'c1')]],
    n: [['So remember when you said "I\'ve got you"?', 'I waved again. There\'s a new picture.'], [
      o('I messed up. Dinner\'s on me', 'And dessert', 'You\'re forgiven. I ordered the lobster. Twice.', 'c.4 $-2'),
      o('Get open better', 'Ouch', 'Wow. Okay. Wow.', 'c-1 s3')]] },
  dd: { from: 'mate', ok: c => c.now.dd, title: 'About that jersey', what: 'You bet a teammate you would get a double-double.',
    y: [['All right. You got it. I saw the box score. I checked it for mistakes.', 'I\'m at the airport. In your jersey. A child asked me for your autograph.'], [
      o('Did you sign it?', 'Please say yes', 'I signed it as you. I\'m a man of honor.', 'c1.3 f2'),
      o('Double or nothing', 'Never stop', 'No. No! I look terrible in this color.', 'c1 s3')]],
    n: [['Tick tock. Time\'s up. No double-double.', 'It\'s ironed. It\'s waiting on your chair.'], [
      o('Wear it with pride', 'A bet is a bet', 'You wore it all the way to the hotel. The pictures are framed.', 'c1.1 f2'),
      o('I left it on the bus', 'Did you?', 'You \'left it on the bus\'. Sure. Nobody believes you.', 'c-.6')]] },
  momgoal: { from: 'mom', ok: c => c.now.hi >= c.goal, title: 'It\'s your mother', what: 'You promised your mother {goal} points.',
    y: [['You did it! I said a number and you got it!|{nowhi} points', 'I screamed so loud the neighbors came. Then they stayed for cake.'], [
      o('Happy birthday, Mom', 'From all of you', 'Best one yet. Better than the year you were born, and I got you that year.', 's6 c.3'),
      o('Save me some cake', 'Priorities', 'It\'s in the mail. With ice. I don\'t know how mail works.', 's5 c.5')]],
    n: [['So my birthday came and went.|Your best was {nowhi}', 'It\'s fine. I told the street you were tired.'], [
      o('Next one\'s yours', 'You mean it', 'I know it is. I\'m not worried. I was never worried.', 's6'),
      o('I sent flowers', 'You did', 'They\'re beautiful. They\'re not points, but they\'re beautiful.', 's3 $-1')]] },
  playoffs: { from: 'press', ok: c => c.seed <= 8, title: 'My reminder went off', what: 'You told a reporter this was a playoff team.',
    y: [['You told me to write it down. I wrote it down.|{seedo} in the {conf}', 'Everybody in my office laughed at me. Nobody\'s laughing now. Any comment?'], [
      o('Now write that we win a round', 'Again', 'You\'re unbelievable. It\'s going on the front.', 'f4 s4'),
      o('My teammates did it', 'Share it', 'They cut it out and hung it in the locker room.', 'c1.4 f2')]],
    n: [['So. You told me to write it down.|{seedo} in the {conf}', 'I have to run something. I\'d rather run it with you than about you.'], [
      o('I meant it, and I still do', 'It\'s not over', 'That\'s the quote. It\'s a good one. I hope you\'re right.', 'f2 c.7'),
      o('I was wrong. That\'s on me', 'Own it', 'People respected that more than the promise, I think.', 'f3'),
      o('No comment', 'Click', 'Okay. "The rookie declined to comment." It\'s not going to read well.', 'f-3')]] },
  ppg: { from: 'brand', ok: c => c.now.pts >= c.upn, title: 'Chase again! Numbers day', what: 'You took a bonus to average {up} points.',
    y: [['You did it! You hit the number! I\'m standing on a chair!|{nowpts} points a game', 'The money\'s on its way. Where do you want it?'], [
      o('My account, please', 'Two hundred thousand', 'Sent. The numbers team loves you now. Officially.', '$200'),
      o('Put half in the park courts', 'Back home', 'I\'m crying again. Oregon is crying. It\'s a whole thing.', '$100 f6'),
      o('Buy the team shoes', 'Everybody eats', 'Fifteen pairs. Fifteen very happy grown men.', '$140 c1')]],
    n: [['So. The number. The numbers team has gone very quiet.|{nowpts} a game. The deal was {up}', 'No bonus. But I still love you. I\'m allowed to say that.'], [
      o('Next year', 'Shrug', 'Next year! I\'m writing it on my hand.', 's2'),
      o('I was busy winning', 'Is that true?', 'I\'ll tell them that. It\'s a better story than the number anyway.', 'c.6 f1')]] },
  pat: { from: 'pat', ok: () => root.__luck ? root.__luck() < .7 : Math.random() < .7, title: 'It\'s Pat', what: 'You lent Big Pat forty thousand dollars.',
    y: [['The boat came in.', 'I mean it. It won a race. I didn\'t know it was a race. Here\'s your money, and some of theirs.'], [
      o('Pat, you\'re a legend', 'He is', 'I\'m an equipment manager. But thank you.', '$110 c1'),
      o('Keep the extra', 'For the boat', 'She\'s getting a new engine. There\'s a bed in there with your name on it.', '$40 c1.6')]],
    n: [['About the boat.', 'It\'s under the lake. Nobody\'s hurt. I\'m very sorry about your money.'], [
      o('Are you okay?', 'That\'s what matters', 'I\'m okay. You asked about me first. I won\'t forget that.', 'c1.7'),
      o('Pay me when you can', 'Fair', 'Fifty a week. I\'ve done the math. You\'ll be forty.', 'c.6 $5')]] },
  rival: { from: 'rival', ok: c => c.ppgn > c.rppgn, title: 'You know who this is', what: 'You bet a fellow rookie that you would outscore him.',
    y: [['Fine. I can read a stat sheet.|You {ppg}, him {rppg}', 'Enjoy it. I\'m in the gym right now. I\'m calling you from the gym.'], [
      o('I\'m asleep and still ahead', 'Rub it in', 'I hate how good that was.', 's5 f3'),
      o('You\'re really good, you know', 'He is', 'Shut up. Thanks. Shut up.', 'c.4 f2 s3')]],
    n: [['I\'m ahead. I had it printed on a shirt.|Him {rppg}, you {ppg}', 'I\'m sending you one. What size are you?'], [
      o('Send it. I\'ll wear it at practice', 'Fuel', 'You wore it every day until it fell apart. So did the guys guarding you.', 's9'),
      o('We\'ve got more wins', 'Do you?', 'Didn\'t ask about wins. But okay. Fair. Okay.', 'c.8')]] }
};

/* what the agent says when you pick the risky one */
const PUSH = ['You sure? This could go either way.', 'That\'s a coin flip, you know that.', 'I\'ll back you. I just want you to say it twice.', 'I can think of three ways this goes wrong. Still in?', 'Bold. I like it. I also don\'t like it. Final answer?'];

/* if you let it ring: what they leave behind, and what it costs */
const MISSED = {
  agent: ['It\'s Dana. You didn\'t pick up, so I made the call for you. If you wanted something else, there\'s a green button on your phone.|Dana picked: {pick}', ''],
  coach: ['It\'s your coach. I don\'t leave messages.', 't-2'],
  gm: ['Hi, it\'s upstairs. It was going to be a good talk. Never mind, I\'ll decide on my own.', 'm-1'],
  mate: ['Bro. BRO. You\'re looking at the phone right now, aren\'t you.', 'c-.6'],
  mom: ['It\'s your mother. I know you saw this. I\'m not upset. I\'m telling everyone I\'m not upset.', 's-2'],
  press: ['Marcus Webb. No problem, I\'ll write that you couldn\'t be reached.', 'f-2'],
  brand: ['Chase! No worries! All good! I\'ll try the other rookie! Kidding! Not kidding!', '$-10'],
  pat: ['...', 'c-.3'],
  rival: ['Scared. Knew it.', 'f-1']
};

/* ---- texts that drop in while the season runs: id, who, only if, text ---- */
const T = [
['first', 'mom', g => g.day === 1, 'I saw the whole game. Even the parts you weren\'t in.'],
['first2', 'agent', g => g.day === 1 && g.pick, 'Pick {pick} and already on TV. Told you.'],
['undr', 'agent', g => g.day === 1 && !g.pick, 'Sixty teams passed on you. Well, thirty. Twice. Enjoy this.'],
['forty', 'rival', g => g.b[0] >= 40, '{pts}? Okay. OKAY. I see you.'],
['forty2', 'agent', g => g.b[0] >= 40, '{pts} points. I have 114 missed calls. I\'m not answering any of them, I\'m watching it again.'],
['thirty', 'mom', g => g.b[0] >= 30, '{pts} points!!! Your aunt says well done. Your aunt never says well done.'],
['thirty2', 'mate', g => g.b[0] >= 30, 'I had front row seats to that. I was on the floor with you. Still counts.'],
['td', 'coach', g => g.dbl >= 3, 'Triple-double. Fine. Practice is at ten.'],
['td2', 'pat', g => g.dbl >= 3, 'Kept the ball. It\'s in your locker. Don\'t wash it.'],
['bigreb', 'coach', g => g.b[1] >= 15, '{reb} rebounds. That\'s how you get paid.'],
['bigast', 'mate', g => g.b[2] >= 12, '{ast} assists. I\'m naming my next kid after you.'],
['blocks', 'pat', g => g.b[4] >= 5, 'Somebody\'s shot just landed in my laundry cart. Yours?'],
['steals', 'coach', g => g.b[3] >= 5, 'That\'s the defense I was talking about. Do it again so I know it wasn\'t luck.'],
['zero', 'mom', g => g.m >= 14 && g.b[0] <= 2, 'It\'s only one game. Do you want soup?'],
['zero2', 'rival', g => g.m >= 18 && g.b[0] <= 4, 'saw the box score. you good?'],
['blow', 'mate', g => g.w && g.mg >= 28, 'Do you think they want us to stop'],
['blown', 'agent', g => !g.w && g.mg >= 28, 'Don\'t open the internet tonight.'],
['blown2', 'mate', g => !g.w && g.mg >= 28, 'Nobody talk to me until Thursday.'],
['one', 'pat', g => g.w && g.mg <= 2, 'My heart can\'t take many more of those.'],
['onel', 'coach', g => !g.w && g.mg <= 2, 'One rebound. That\'s all it was. One.'],
['win5', 'mate', g => g.win === 5, 'FIVE IN A ROW. Nobody shave.'],
['win8', 'agent', g => g.win === 8, 'Eight straight. A man on the street hugged me.'],
['lose5', 'mom', g => g.lose === 5, 'Your cousin\'s team also lost five. They are nine years old. I thought it might help.'],
['lose7', 'press', g => g.lose === 7, 'Seven straight. If you want to talk, I\'m around. As a person, not a reporter.'],
['hurt', 'mom', g => g.hurt, 'I saw you go down. CALL ME. Not now. When you can. NOW.'],
['hurt2', 'mate', g => g.hurt, 'Saved your seat on the bench. It\'s the comfy one.'],
['back', 'pat', g => g.backs, 'Welcome back. Your shoes missed you.'],
['revenge', 'agent', g => g.old && g.w, 'You beat your old team. I\'m framing the box score.'],
['revenge2', 'mate', g => g.old && !g.w, 'Your old team said hi. By beating us.'],
['g41', 'agent', g => g.day === 41, 'Halfway. {ppg} a night. I\'d like to see your September self hear that.'],
['snow', 'mom', g => g.day === 36, 'It\'s snowing here. Is it snowing there? Do you own a coat?'],
['tax', 'agent', g => g.day === 62, 'Your accountant would like to know what "Big Pat, boat" means.', g => g.patted],
['ladder', 'press', g => g.day === 33 && g.ppg >= 14, 'New rookie ladder is out. You\'ll like this one.'],
['old', 'coach', g => g.day === 48 && g.trust >= 2, 'Watched your film from October tonight. Different player. That\'s all.'],
['cold', 'coach', g => g.day === 48 && g.trust <= -2, 'My door is open. It has been open since November.'],
['fanm', 'brand', g => g.day === 57 && g.fans >= 4, 'A kid at my gym was wearing you!! On his BACK!! I took a photo of a stranger\'s child!!'],
['spring', 'pat', g => g.day === 76, 'I ordered playoff towels. Don\'t make me return them.', g => g.seed <= 10],
['nospring', 'pat', g => g.day === 76, 'I ordered golf balls. We\'ll talk.', g => g.seed > 12]
];

/* a choice from an earlier call that comes back as a text: call, answer, days later, who, text */
const ECHO = [
['cereal', 0, 6, 'mom', 'I bought eleven boxes. They only had eleven.'],
['cereal', 2, 6, 'press', 'I was at one of those schools today. They have your face over the milk. It\'s sweet, actually.'],
['prank', 0, 5, 'pat', 'I have forty left shoes and one question.'],
['dog', 0, 6, 'coach', 'The dog was on time today. I\'m just mentioning it.'],
['dog', 2, 7, 'mom', 'He sleeps on your bed now. You can have the sofa.'],
['court', 0, 7, 'mom', 'I drove past the court. The lights were on. I sat there for a while.'],
['court', 2, 5, 'mate', 'There\'s a video of you losing to a guy in jeans.'],
['kid', 0, 5, 'agent', 'The little girl\'s mother wrote. She wants to know why you only got a seven. So do I.'],
['dinner', 0, 6, 'mate', 'That dinner, man. I\'m still full. You\'re one of us now.'],
['dinner', 1, 6, 'mate', 'I know you split the bill. I know everything.'],
['meme', 0, 6, 'rival', 'I\'m drinking out of your face right now.'],
['chess', 2, 5, 'pat', 'Knight to F6. Tell nobody.'],
['invest', 0, 6, 'agent', 'I ate at your cousin\'s restaurant. I also got my car washed. I also did squats. I\'m confused.'],
['car', 0, 6, 'mate', 'Discount Dave! Discount Dave! Discount Dave!'],
['advisor', 2, 5, 'mom', 'I moved the sofa again. It was better before. I love this house.'],
['flight', 1, 6, 'pat', 'Roof\'s holding. Rained all night. Thought of you.'],
['podcast', 0, 6, 'mate', 'You ranked me FOURTH?'],
['refs', 2, 5, 'brand', 'The quote shirt outsold the shoe!! I have complicated feelings!!'],
['yoga', 0, 6, 'mate', 'Downward dog at six. Bring the mat. The mat, bro.'],
['home', 1, 7, 'mom', 'You called two Sundays in a row. Who are you and what did you do with my child?'],
['weather', 0, 5, 'mate', 'I still have the karaoke video. I\'m waiting for the right moment.'],
['sandwich', 0, 6, 'press', 'I ordered the sandwich. I am writing this lying down.'],
['fight', 0, 6, 'mate', 'He saved you a seat on the bus. Look at you two.'],
['speech', 0, 6, 'coach', 'I heard about the meeting. I wasn\'t supposed to. Good.'],
['number', 2, 5, 'mate', 'Is that you in the good parking spot? How?'],
['burner', 2, 5, 'rival', 'The burner thing is the first time I\'ve liked you.'],
['mascot', 1, 5, 'pat', 'Mascot wants a rematch. He\'s been practicing in the hallway.'],
['rumor', 2, 5, 'agent', 'You can turn your phone back on now. Hello? Hello.']
];
root.ARCS = { PEOPLE, list: A, BACK, PUSH, MISSED, TEXTS: T, ECHO, count: A.length, moods: { YES, NO },
  coach: ['Hal Brennan', 'Ray Dufresne', 'Walt Okoro', 'Gene Marchetti', 'Lou Castellano', 'Art Lindgren', 'Moses Tate', 'Vic Sorrell', 'Earl Whitcomb', 'Don Pruitt'],
  gm: ['Leon Hargrove', 'Pete Vance', 'Sam Okafor', 'Curtis Bell', 'Ivan Kessler', 'Theo Marsh'] };
if (typeof module !== 'undefined') module.exports = root.ARCS;
})(typeof window !== 'undefined' ? window : globalThis);
