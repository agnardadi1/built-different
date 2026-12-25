/* Calls that only make sense after the rookie year. Same writing rules as arcs.js.
   x: something real happens: extend, more, demand, join. */
(function (root) {
const A = root.ARCS || (typeof require !== 'undefined' ? require('./arcs.js') : null);
const o = (b, s, r, fx, x) => ({ b, s, r, fx: fx || '', ...(x || {}) }), q = (b, s, p, r, fx, r2, fx2, x) => ({ b, s, ch: p, r, fx: fx || '', r2, fx2: fx2 || '', ...(x || {}) });
/* ---- during the season, from year two on ---- */
A.list.push(
['k-kid', 'coach', '01', c => c.y >= 5, 'About the kid', ['There\'s a nineteen-year-old who wants your minutes. He told me so. At breakfast.', 'What do I tell him?'], [
  o('Tell him to come and take them', 'Smile while you say it', 'He wrote that down. He\'s at your elbow every practice now.', 's2 d.4'),
  o('I\'ll teach him', 'Somebody taught you', 'He follows you around like a duck. The whole room is better for it.', 'c1.6 m-1'),
  o('Give him a few', 'Save your legs', 'You just made my week. Rest those legs.', 'fresh m-2 t1')]],
['k-tape', 'pat', '012', c => c.fading, 'Got a minute?', ['I\'ve taped a lot of ankles. Yours have started talking back.', 'How are you really?'], [
  o('Never better', 'He has heard that one', 'That\'s what the last guy said. Good liar, too.', 's1.5 risk'),
  o('A little slower', 'Say it to somebody', 'So be smarter. Get there early. That part\'s free.', 'd.5 a2'),
  o('Just tape it', 'Twice around', 'Taping it. Twice around, like always.', 'c.5')]],
['k-poster', 'coach', '01', c => c.y >= 7, 'It\'s about the young guys', ['I\'ve got kids in here who had your poster.', 'They stare. It\'s getting weird.'], [
  o('Do I look that old?', 'Be careful, coach', 'You look like a man who knows where to stand.', 'd.5'),
  o('Put me to work', 'Use it', 'Good. Film, nine o\'clock. You\'re running it.', 'c1.2 t1'),
  o('Tell them to box out', 'Poster or not', 'I did. They only wrote it down because you said it.', 'r3 c.7')]],
['k-return', 'mom', '01', c => c.homes > 1, 'I bought a ticket', ['You\'re playing your old team this week. I bought a ticket.', 'They\'d better clap.'], [
  o('They\'ll boo, Mom', 'Prepare her', 'Then I\'ll boo them. I\'ve been practicing.', 'f1.6'),
  o('I left on good terms', 'Mostly', 'I know. You\'re a good boy. Score a lot anyway.', 's3'),
  o('Wear our colors', 'Please', 'I had one made. Half and half. It\'s hideous.', 'f1.5 c.4')]],
['k-ringless', 'press', '12', c => c.y >= 8 && !c.rings, 'You know what I have to ask', ['Great career. No ring. People are starting to say it out loud.', 'So I\'d rather say it to you first.'], [
  o('They\'re right', 'It stings', 'That\'s the most honest thing anybody\'s told me this year.', 's3 f1.5'),
  o('There\'s still time', 'You think', 'Is there? I\'m asking as a friend. I think I\'m your friend.', 'c.8'),
  o('Write about basketball', 'Hang up slowly', 'I\'ll write about the other thing too. Sorry.', 'd.5 t.5')]],
['k-ringed', 'rival', '012', c => c.y >= 3 && c.rings >= 1 && c.rival, 'Nice jewelry', ['I saw a picture of you with the ring on. At a gas station.', 'Who wears it to a gas station?'], [
  o('Want to hold it?', 'Generous', 'Yes. No. Send a picture.', 'f1.6'),
  o('You\'ll get yours', 'Mean it', 'Don\'t be nice to me. It\'s unsettling.', 'c.7'),
  o('I\'m getting another one', 'Out loud', 'Over my dead body. And I\'m very healthy.', 's3')]],
['k-tired', 'mom', '12', c => c.y >= 9, 'You sound tired', ['You sound tired.', 'You\'ve been doing this for so long. I still have the first pair of shoes.'], [
  o('I love it, Mom', 'You do', 'I know you do. It worries me, and it\'s my favorite thing about you.', 's2 f1'),
  o('I am tired', 'You can say it here', 'Then sleep. Nobody ever lost a game by sleeping.', 'rest c.4'),
  o('Are you eating?', 'Turn it around', 'Don\'t you turn that around on me.', 'c.6')]],
['k-money', 'agent', '01', c => c.y >= 5, 'Your accountant called', ['Your accountant called me. He was crying, but the good kind.', 'Do we do something smart with it, or something fun?'], [
  o('Something smart', 'Boring is good', 'Very dull. Very good. You own part of a parking lot.', '$250'),
  q('Something fun', 'You only live once', .4, 'You own a bowling alley and it makes money. I\'m as shocked as you are.', '$600 f1', 'You own a bowling alley.', '$-400 c.5'),
  o('Give some of it away', 'Quietly', 'They\'re putting your mother\'s name on a library.', 'f3 $-150')]],
['k-grandpa', 'mate', '012', c => c.y >= 8 && c.oldest, 'We did the math', ['We did the math in the locker room. You\'re the oldest guy here.', 'Rookie wasn\'t born when you got drafted. Okay, he was. Barely.'], [
  o('Respect your elders', 'Sit down, son', 'Yes sir. Right away, grandpa sir.', 'c1.2'),
  q('Want to race?', 'Both ends', .4, 'You won. Nobody\'s talking. It\'s very quiet in here.', 'c1.4 f1', 'You pulled something. It was close, though.', 'out3 c1'),
  o('I know where the good food is', 'In every city', 'That\'s it. That\'s real leadership.', 'c1.5')]],
['k-shoe', 'brand', '01', c => c.y >= 4 && c.fans >= 0, 'Your new shoe!', ['It\'s your new shoe! It lights up when you\'re nervous!', 'We can\'t turn it off. That\'s the only thing.'], [
  o('What if I\'m never nervous?', 'Lie', 'Then it\'s just a shoe! That\'s even better!', '$120 f1'),
  o('Make a cheaper pair', 'For the kids', 'Cheaper! Oh, that\'s radical. Oregon needs to sit down.', 'f3 $20'),
  o('Is it mustard?', 'You have to know', 'We don\'t talk about mustard.', 'f1.5 $80')]]
);
/* ---- in the summer. c.left: years on the deal, c.rank: how good your team should be ---- */
A.summer = [
['s-ext', 'agent', c => c.left === 1 && c.ovr >= 66, 9, 'They want to talk early', ['They want to lock you up a year early.', 'Sign now and sleep well, or play it out and bet on yourself.'], [
  o('Sign it', 'Safe, and a little cheaper', 'Done. Buy your mother something.', 'c.6', { x: 'extend' }),
  q('Tell them it\'s not enough', 'See who blinks', .5, 'They blinked. I love this job.', 'c.3', 'They laughed and left the room. So we wait.', 's1', { x: 'more' }),
  o('I\'ll bet on myself', 'Free agent next summer', 'Brave. I\'ll warm up the phones for next year.', 's2.5')]],
['s-champ', 'coach', c => c.champ && !c.ship, 8, 'Champion', ['I\'ve watched the last two minutes eleven times.', 'Go home. Eat something. Then call me, because I want another one.'], [
  o('I\'m already in the gym', 'You really are', 'Of course you are. I love this job.', 's2 t1'),
  o('Let me enjoy it', 'You earned it', 'A week. You get one week.', 'c1.2 fresh'),
  o('What are you having, coach?', 'It is nine in the morning', 'Champagne and eggs. Don\'t tell my wife.', 'c1.5')]],
['s-finals', 'mate', c => c.lostFinals && !c.ship, 8, 'You up?', ['I keep seeing that last shot.', 'We were right there, man.'], [
  o('Next year', 'Say it', 'Next year. Say it again.', 'c1.4 s1'),
  o('We get them back', 'You mean it', 'I printed the score. It\'s on my fridge.', 'd.5 s2'),
  o('Go be with your kids', 'Good friend', 'Yeah. Yeah. They don\'t even care who won.', 'c1 fresh')]],
['s-bad', 'gm', c => c.wins <= 27 && c.y > 2 && c.left > 0 && !c.ship, 5, 'Honest question', ['That was a hard year to watch. I watched all of it.', 'Do you still want to be here?'], [
  o('I do', 'Finish what you started', 'Then I\'ll get you some help. That\'s a promise from me, for once.', 'c1.6 f1.5'),
  o('Get me out', 'He asked', 'I figured. I\'ll start making calls.', '', { x: 'demand' }),
  o('Ask me in October', 'Fair enough', 'Fair. I\'d ask me in October too.', 't1')]],
['s-ring', 'agent', c => c.y >= 8 && !c.rings && c.rank > 8 && c.left > 0, 6, 'The one thing missing', ['You\'ve got everything except one thing.', 'I can make some calls, or we stay and try to finish it here.'], [
  o('Make the calls', 'Chase it', 'Give me a day. Don\'t answer strange numbers.', '', { x: 'demand' }),
  o('We finish it here', 'Loyal', 'Loyal. That\'s rare. I\'ll make sure they know it.', 'c1.5 f2'),
  o('Let me sleep on it', 'Not today', 'Sleep on it. Just don\'t sleep for five years.', 'c.3 fresh')]],
['s-join', 'rival', c => c.y >= 4 && c.rival && c.left > 0 && !c.riv2, 4, 'Hear me out', ['What if we stopped all this and played together?', 'I know. I hate it too.'], [
  q('I\'m listening', 'Same team, for once', .45, 'It\'s done. I\'m your teammate. This is so weird.', 'c1', 'They said no. Forget I ever said anything.', 's2', { x: 'join' }),
  o('I\'d rather beat you', 'Of course you would', 'Good. I was hoping you\'d say that.', 's3'),
  o('Who put you up to this?', 'Suspicious', 'My mother. She likes you.', 'f1.5')]],
['s-number', 'press', c => c.mile, 9, 'A very round number', ['Somebody in the stats department just screamed.', 'You passed a very round number this year.|{mile} career points'], [
  o('I was counting', 'Every one', 'So was everybody. You were the only one who didn\'t look up.', 'f2'),
  o('It\'s just math', 'Shrug', 'It\'s a lot of math.', 'c.8'),
  o('Who was the first one against?', 'You forgot', 'I looked it up. He\'s a dentist now.', 'f1.5')]],
['s-when', 'mom', c => c.y >= 10, 4, 'I\'m not asking', ['I\'m not asking when you\'re going to stop.', 'I\'m asking if you\'ve thought about it. That\'s different.'], [
  o('Not yet', 'True', 'Good. Don\'t tell me when. Tell me after. With cake.', 's2'),
  o('A little', 'Also true', 'That\'s all right. You\'ll know. You always knew when to leave a party.', 'c.5 fresh'),
  o('When it stops being fun', 'Your rule', 'Your uncle said that about fishing. He still goes.', 'f1 s1')]],
['s-slip', 'pat', c => c.fading, 7, 'Your shoes', ['Your shoes are wearing out on the other side now.', 'That\'s how I know. The numbers come later.'], [
  o('How long have I got?', 'Ask him straight', 'Nobody knows that. Anybody who says he does is selling something.', 'c.4'),
  o('Make me better shoes', 'Worth a try', 'I\'m not a wizard. I\'ll ask a wizard.', 's1.5'),
  o('I could stop now', 'Out loud, once', 'You could. Go out tall. There\'s worse ways.', 'f1')]],
['s-rivalout', 'rival', c => c.rivOut, 20, 'It\'s me', ['I\'m done. I wanted you to hear it from me.', 'Somebody has to keep making you angry, and I can\'t do it from the couch.'], [
  o('You made me better', 'He did', 'Shut up. You too. Shut up.', 's2.5'),
  o('One last game?', 'Driveway', 'Driveway. Sunday. Bring water, you\'re old.', 'f1 c.6'),
  o('Who\'s going to call me now?', 'Good question', 'I\'ll still call. I\'ve got nothing else to do.', 'f1.5')]],
['s-work', 'coach', c => c.y > 1, 2, 'Summer plans', ['What are we working on this summer?', 'I\'m asking because last time somebody told me vibes.'], [
  o('The jumper', 'Five hundred a day', 'Five hundred a day. I\'ll count.', 's3'),
  o('My body', 'Weights, sleep, repeat', 'Good. The boring answer is usually the right one.', 'fresh d.4'),
  o('Passing', 'Make them better', 'I could kiss you. I won\'t.', 'a5 c.6')]],
['s-where', 'agent', c => c.y > 1, 2, 'Where are you?', ['Three weeks until camp. Where are you right now?', 'Please say a gym.'], [
  o('A gym', 'Bounce a ball for her', 'I\'m so proud. I\'m also going to check.', 's2 d.4'),
  o('A beach', 'She can hear it', 'Good. Stay there. You looked like a ghost in May.', 'fresh c.5'),
  o('My mother\'s kitchen', 'Obviously', 'That explains why she called me.', 'f1 c.9')]],
['s-flag', 'press', c => c.nat, 60, 'Wearing the flag', ['The national team wants you this summer. It\'s six weeks.|{natl}', 'Your coach wants you on a couch. Who wins?'], [
  o('I\'m playing', 'For the flag', 'You cried during the anthem. I have it in high quality.', 'f1', { x: 'flag' }),
  o('I\'m resting', 'Couch wins', 'Your coach just sent me a thank you card.', 'fresh t1'),
  o('Ask my mother', 'She has a flag ready', 'She answered before I finished the question.', 'f1', { x: 'flag' })]]
];
/* ---- the last call. The body is empty, or you decided ---- */
A.last = {
  long: ['pat', 'Come by the locker room', ['I\'ve got your shoes here. I don\'t think I should lace them.', 'It\'s not one thing, kid. It\'s all the things. You used every bit of it.'], [
    o('I know', 'You do', 'I know you know. Come by. I\'ll put the kettle on.'), o('One more year?', 'Ask anyway', 'There isn\'t one in there. I looked. I\'d have told you.'), o('It was a good run', 'It was', 'It was the best thing I ever carried bags for.')]],
  mid: ['agent', 'Sit down first', ['The doctors called me first. I made them.', 'That\'s it. There\'s no next season in that body. I\'m so sorry.'], [
    o('Are they sure?', 'Please', 'Three of them. I paid for a fourth.'), o('Okay', 'It is not okay', 'You\'re allowed to not be okay. Take the week.'), o('What do I do now?', 'Good question', 'Anything. That\'s the scary part. It\'s the good part too.')]],
  short: ['mom', 'Come home', ['Come home.', 'They told me on the phone. I\'m making the soup.'], [
    o('That was so fast', 'It was', 'It was. Some people never get one day of it.'), o('I\'m okay', 'You are not', 'You\'re not. Come home anyway.'), o('Was I any good?', 'Ask your mother', 'You were mine and you were on television. You were wonderful.')]],
  choice: ['agent', 'You\'re sure?', ['You\'re sure? I have the statement ready. I\'ve had it ready for years. Don\'t be mad.', 'Say it out loud once. For me.'], [
    o('I\'m done', 'Three seconds of quiet', 'Then we\'re done. Hang up. Go outside.'), o('Put something funny in it', 'Always', 'I thanked Discount Dave. You\'ll see.'), o('Thank you, Dana', 'For all of it', 'Don\'t. I have eleven calls to make and I can\'t make them crying.')]]
};
/* ---- the messages waiting for you that night ---- */
A.mail = {
  mom: 'I watched every one. Even the ones that started after midnight. I\'m so proud I could burst. Call me back.',
  coach: 'It\'s your coach. I told you I don\'t leave messages. This one\'s different. It was an honor. That\'s all. Goodbye.',
  rival: 'So that\'s it, huh? I kept count, you know. All these years. I\'m not telling you who won. It was you. Don\'t call me.',
  pat: 'Your locker\'s empty. I left the left shoe. Somebody should.',
  mate: 'Hey. My kids still talk about that night at our house. Time\'s crazy, man. Love you.',
  gm: 'They\'re picking a date for your jersey. I picked the spot. I can see it from my desk.',
  press: 'Marcus Webb. I\'m writing it now. It\'s long. You made it easy.'
};
if (typeof module !== 'undefined') module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
