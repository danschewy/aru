"""One lexicon supplies the printed book, type desk, and spelling tests."""
from collections import OrderedDict

VOWELS = 'aiueo'
ROWS = ['ieaou', 'ktpfs', 'gdbvz', 'mnhx', 'wlyr']
ORDER = ''.join(ROWS)
# key, IPA, verb or image, sensation, pencil instructions, practice
ENTRIES = [
 ('a', 'a', 'Open', 'Let the jaw open. Keep the tongue low. Say ah.', 'Sweep a bowl. Leave the top open. Place the point low inside.', 'Make it easy for someone to leave.'),
 ('i', 'i', 'Self', 'Hold ee. The tongue rises toward the front.', 'Stand a stem on a foot. Place the point high on the left.', 'Begin with what you know firsthand.'),
 ('u', 'u', 'Other', 'Round the lips for oo. The tongue rises toward the back.', 'Lift a curve and send out an arm. Place the point high on the right.', 'Leave the other person their own answer.'),
 ('e', 'e', 'Sight', 'Lower a little from ee, as in Spanish mesa. Keep it steady.', 'Close two lids around a point just left of center.', 'Look twice before naming what you see.'),
 ('o', 'o', 'Sound', 'Lower a little from oo, as in Spanish dos. Keep the lips round.', 'Curl an ear toward the point on the right. Add the inner fold.', 'Let a voice finish.'),
 ('k', 'k', 'Cut', 'Lift the back of the tongue to the soft palate. Let go.', 'Cross two cuts. Leave their ends apart.', 'A refusal is a complete answer.'),
 ('g', 'ɡ', 'Join', 'Use the closure of k with voice, as in go.', 'Bind the two cuts with a long arch around both sides.', 'Only say we when the others have spoken.'),
 ('t', 't', 'Stop', 'The tongue tip meets the ridge behind the upper teeth, then releases.', 'Draw a wall. End the cross stroke at it.', 'A pause can be the kindest answer.'),
 ('d', 'd', 'Move', 'Voice the partner of t. Feel the beat in da, da, da.', 'Pass through the wall and turn the end upward.', 'Give an intention a first step.'),
 ('p', 'p', 'Send', 'Close the lips, then release a puff as in pea.', 'Bend a lip into a beak. Sweep back without closing it.', 'Offer something the other person can decline.'),
 ('b', 'b', 'Receive', 'Bring the lips together for the voiced partner of p.', 'Return to the beak and close a small pocket beneath it.', 'You can receive a story before deciding what you believe.'),
 ('f', 'f', 'Doubt', 'Let air brush the lower lip and upper teeth.', 'Leave a slit between a short flick and a long bend.', 'Let uncertainty be visible.'),
 ('v', 'v', 'Pledge', 'Hold the shape of f and let the voice vibrate.', 'Bring the long bend around to make a loop.', 'Promise what is yours to do.'),
 ('s', 's', 'Signal', 'Let a narrow stream hiss near the front teeth.', 'Make one wave, a crest and a hollow.', 'A signal can be missed. Check that it arrived.'),
 ('z', 'z', 'Count', 'Keep the hiss and add a buzz. Alternate sss and zzz.', 'Carry the wave back along the ground as a tally.', 'Count the people who could not answer, too.'),
 ('m', 'm', 'Feel', 'Let the lips touch. Hum through the nose.', 'Make two shallow lips that almost meet at the center.', 'Name what you feel before explaining it.'),
 ('n', 'n', 'Need', 'Keep the hum. Let the tongue take over the closure from the lips.', 'Lift an arch. Keep the space beneath it empty.', 'Ask what would help.'),
 ('h', 'h', 'Breathe', 'Let breath pass as in home. The vowel shapes the opening.', 'Draw two soft streams traveling in the same direction.', 'Leave room for another breath.'),
 ('x', 'x', 'Release', 'Say kh as in Bach. Air passes a narrow gap at the back. Let it open into ah.', 'Begin with two banks close together. Let them spread apart.', 'Set down the reply you were rehearsing.'),
 ('w', 'w', 'Flow', 'Round the lips and glide straight into the next vowel.', 'Let one hollow spill into a second one.', 'Change course when the ground changes.'),
 ('l', 'l', 'Grow', 'Hold the l in light. Touch the ridge behind the teeth. Air can pass along the sides.', 'Raise a stem to meet the top. Let a leaf go out on each side.', 'When the middle is blocked, growth can find a way around.'),
 ('y', 'j', 'Choose', 'Start high and forward. Glide into a vowel as in yes.', 'Let a single path rise and divide. Keep both exits open.', 'A real choice includes no.'),
 ('r', 'ɾ', 'Return', 'Tap the tongue once, as in Spanish pero. No sustained roll is needed.', 'Circle back. Make one small turning tip where the ends meet.', 'Come back to what you said you would do.'),
]
LETTERS = {k:dict(ipa=ipa,meaning=meaning,feel=feel,draw=draw,reminder=reminder)
           for k,ipa,meaning,feel,draw,reminder in ENTRIES}

# The five columns are space, self, other, sight and sound. Related uses
# follow the same direction where possible. Each short reading is learnable
# on its own. The design associations are mnemonic, not etymological claims.
TABLE = OrderedDict([
 ('',  ('open room · peace','I · me','you','sight · form','sound · voice')),
 ('t', ('stop','stay here','wait','hide','silence')),
 ('d', ('move · change','left','right','up','down')),
 ('k', ('no · negate','alone','different','out of sight','unheard')),
 ('g', ('yes · accept','we speakers','you and I','same · match','agree')),
 ('p', ('give','from here','from there','shine','speak')),
 ('b', ('receive','toward me','toward you','see','hear')),
 ('f', ('unknown · what','think','possible · if','seem','by report')),
 ('v', ('promise','take responsibility','trust','check','testify')),
 ('s', ('signal','name','that one','mark · write','message')),
 ('z', ('zero','one','two','three','four')),
 ('m', ('touch','feel','care for','surface','vibration')),
 ('n', ('help','need','ask after','seek','call')),
 ('h', ('space','near','far','sky','breath')),
 ('x', ('let go','settle myself','give room','refocus','tune')),
 ('w', ('water','drink','flow','wave','sound of water')),
 ('l', ('live · grow','body','new life','light','sing')),
 ('y', ('choose','want','your choice','look','listen')),
 ('r', ('again · turn','before','after · next','orbit','beat')),
])
ROOTS = {c+v:gloss for c,values in TABLE.items() for v,gloss in zip(VOWELS,values,strict=True)}

# A hyphen binds a description into one word. A slash stacks complete units
# in order from physical experience to feeling to chosen response.
WORDS = {
 'a-ru':'room for what comes next', 'a-ma':'open into touch', 'xa-yo':'receptivity',
 'xa-ye':'look with fresh eyes', 'xa-da':'start afresh', 'xa-la':'let grow',
 'da-da':'stride', 'da-bi':'approach me', 'da-bu':'approach you', 'da-pi':'leave here',
 'da-pu':'leave there', 'da-do':'fall', 'da-de':'rise', 'da-re':'go around',
 'da-ru':'continue', 'da-ri':'go back', 'da-ti':'come to rest', 'ha-ti':'shelter',
 'ha-ki':'privacy', 'ha-hi':'here', 'ha-hu':'far away', 'ha-ga':'together',
 'ha-bi':'inside', 'ha-pi':'outside', 'ha-ta':'boundary', 'ha-da':'path',
 'se-ha':'map', 'se-di':'west', 'se-du':'east', 'se-de':'north', 'se-do':'south',
 'li-e':'eye', 'li-o':'ear', 'li-ma':'hand', 'li-da':'foot', 'li-me':'skin',
 'li-po':'mouth', 'li-ho':'lung', 'li-ro':'heartbeat', 'li-ro-da':'racing heart',
 'li-ni':'stomach', 'li-la':'living being', 'li-lu':'child', 'li-hu':'stranger',
 'li-hi':'neighbor', 'li-gu':'companion', 'li-ya':'free person',
 'ba-ho':'smell', 'ba-wa':'taste', 'ba-ma':'feel contact', 'ba-li':'sense within',
 'ya-ho':'sniff', 'ya-ma':'reach out', 'ya-li':'attend to the body', 'ya-wa':'sample a taste',
 'ma-ho':'moving air on skin', 'ma-ta':'hurt someone', 'ma-ga':'embrace',
 'mi-ga':'joy', 'mi-ka':'unease', 'mi-ta':'pain', 'mi-ti':'calm', 'mi-fu':'fear',
 'mi-ki':'loneliness', 'mi-ke':'grief', 'mi-hu':'awe', 'mi-ne':'curiosity', 'mi-mu':'love',
 'mi-ni':'longing', 'mi-ru':'hope', 'mi-pa':'gratitude', 'mi-xa':'relief', 'mi-vu':'confidence',
 'mi-da':'excitement', 'mi-sa-ta':'alarm', 'mi-ka-ta':'anger', 'mi-ri':'nostalgia',
 'mi-tu':'patience', 'mi-gu':'belonging', 'mi-go':'mutual understanding',
 'ni-wa':'thirst', 'ni-li':'hunger', 'ni-ti':'need rest', 'ni-ha':'need space',
 'ni-gu':'need company', 'ni-to':'need quiet', 'ni-la':'food', 'pa-ni-la':'feed',
 'la-ta':'die', 'la-ti':'sleep', 'la-de':'plant', 'la-wa':'aquatic life', 'la-ru':'seed',
 'la-ho':'tree', 'la-hi':'home life', 'la-ge':'kin', 'la-xa':'heal',
 'le-ri':'old light', 'le-hu':'distant light', 'le-ti':'steady light', 'le-da':'flash',
 'le-ta':'dark', 'le-ho':'fire', 'le-ma':'warmth', 'le-ka':'cold',
 'he-pe':'star', 'he-pe-hi':'Sun', 'he-re':'planet', 'he-re-hi':'Earth',
 'he-re-re':'moon', 'he-le':'daylight', 'he-ke':'night', 'he-wa':'cloud',
 'he-wa-do':'rain', 'he-ro':'sky cycle', 'he-hu':'deep sky', 'ha-he':'cosmos',
 'ha-do':'ground', 'ha-do-ti':'stone', 'wa-hu':'sea', 'wa-wu':'river', 'wa-ta':'shore',
 'ho-da':'wind', 'ro-he':'day', 'ro-re':'year', 'ro-li':'pulse', 'ro-hi':'now',
 'sa-ta':'danger', 'sa-na':'distress call', 'sa-hu':'distant signal', 'sa-le':'light signal',
 'sa-mo':'sound signal', 'sa-ma':'touch signal', 'sa-ka':'refusal', 'sa-ga':'assent',
 'sa-fa':'question', 'sa-ba':'reply', 'sa-ku':'dissent', 'sa-ki':'private sign',
 'so-i':'my message', 'so-u':'your message', 'so-gi':'group statement', 'so-fa':'rumor',
 'so-lo':'song', 'so-ro':'poem', 'so-ri':'story', 'so-fu':'imagined story',
 'o-i':'my voice', 'o-u':'your voice', 'o-ta':'abrupt sound', 'o-ru':'echo',
 'se-so':'text', 'se-ri':'record of the past', 'se-ro':'score', 'se-la':'drawing of life',
 'se-yi':'plan', 'se-gi':'shared record', 'se-ku':'another account', 'se-e':'picture',
 'fi-ri':'remember', 'fi-ru':'imagine', 'fi-da':'change my mind', 'fi-ga':'believe',
 'fi-ne':'investigate', 'fi-la':'learn', 'fi-pa':'teach', 'fi-ku':'different view',
 'fi-fu':'hypothesis', 'fi-ge':'compare', 'fi-ke':'forget', 'fi-be':'recognize',
 've-ga':'confirm', 've-ka':'disprove', 'va-ti':'keep a promise', 'va-xa':'release a promise',
 'vi-ma-ta':'own a hurt', 'vi-la':'make amends', 'po-mi-pa':'give thanks',
 'po-vi':'apologize', 'po-ra':'say again', 'po-to':'whisper', 'po-da':'speak sharply',
 'yo-ra':'listen again', 'yo-gu':'listen to each other', 'go-ku':'disagree',
 'gu-ya':'choose together', 'gi-vo':'speak as a group', 'ya-ra':'choose again',
 'fa-li':'who', 'fa-ha':'where', 'fa-ro':'when', 'fa-ni':'why · what need',
 'fa-za':'how many', 'fu-ya':'may choose', 'pa-ya':'give a choice', 'wa-mi-ke':'tears of grief',
}
STACKS = [
 ('xa/mi-fu/da','Courage','Let the breath out. Feel afraid. Take a step.'),
 ('xa/mi-ti/yo','Receptivity','Let go of a reply. Settle. Listen.'),
 ('bo/mi-ka/tu','Restraint','Hear something troubling. Notice the unease. Wait.'),
 ('be/mi-hu/ne','Wonder','See something vast. Feel awe. Go looking.'),
 ('ti/mi-ke/lo','Lament','Stand still. Let yourself grieve. Sing.'),
 ('ba/mi-pa/pa','Generosity','Receive a gift. Feel grateful. Give.'),
 ('bo/mi-mu/ti','Presence','Hear someone. Feel love. Stay.'),
 ('ma/mi-ta/ta','A boundary','Feel contact. It hurts. Stop.'),
 ('ba-li/mi-ne/ye','Self-awareness','Notice your body. Get curious. Look more closely.'),
 ('be/mi-ka/fi-da','Reconsideration','See the evidence. Sit with discomfort. Change your mind.'),
 ('da/mi-ga/lo','Celebration','Move. Feel joy. Sing.'),
 ('ho/mi-ru/la','Renewal','Breathe. Feel hope. Grow.'),
]
SCENES = {
 'First contact':[
  ('a. i ti. u ya.','Peace. I’ll stay here. You choose.'),
  ('a?','Is it safe?'), ('i da bu?','May I move toward you?'),
  ('ya-ka. ta-ti!','I decline. Stop and stay there!'), ('go-ya. i ti.','I agree. I’ll stay here.'),
  ('fa. i ni ha.','I don’t know. I need space.'), ('na!','Help!'),
  ('u ni fa?','What do you need?'), ('i ni wa.','I need water.'),
  ('i pa wa bu.','I offer you water.'), ('i mu u. i ni ki.','I care about you. I need to be alone.'),
 ],
 'Attention':[
  ('ri i bo u.','I heard you.'), ('i yo u.','I’m listening to you.'),
  ('i vu u.','I trust you.'), ('i fi-ga so-u.','I believe what you said.'),
  ('i be u.','I see you.'), ('i ye u.','I’m looking at you.'),
  ('i xa-yo.','I let go of my reply to listen.'),
  ('i ba-li. i mi li-ro.','I turn inward. I feel my heartbeat.'),
  ('i ya-ho. i ba-ho he-wa-do.','I sniff. I smell rain.'),
 ],
 'The silence':[
  ('i bo to.','I hear silence.'), ('i mi li-ro.','I feel my heartbeat.'),
  ('i mi-fu.','I’m afraid.'), ('i fi (u ka mu i).','I think you don’t care about me.'),
  ('u ni fa?','What do you need?'), ('i mu u. i ni ha.','I care about you. I need space.'),
  ('i ti. u ya.','I’ll stay here. You choose.'),
 ],
 'Coming home':[
  ('ri i mi li-ro-da.','My heart was racing.'), ('ri i mi-fu.','I was afraid.'),
  ('ri i fi (fu u mi-ta).','I thought you might be in pain.'),
  ('i mi-xa. u ha-hi.','I feel relieved. You’re here.'),
  ('ri u mi-fu o-i?','Were you afraid of my voice?'),
  ('ga. ri i ni to.','Yes. I needed quiet.'),
  ('i po-vi. i yo u.','I’m sorry. I’m listening.'),
  ('fu u ni to, i tu.','If you need quiet, I’ll wait.'),
 ],
 'Different accounts':[
  ('be, su da-pi.','I saw that person leave.'),
  ('fo, su da-pi.','I was told that person left.'),
  ('fi, su da-pi.','I infer that person left.'),
  ('i ka fi (u da).','I don’t think you’re moving.'),
  ('i fi (u ka da).','I think you’re staying still.'),
  ('i fi (u fi (i ka yo u)).','I think you believe I’m not listening to you.'),
  ('u fi (i ka yo u)?','Do you think I’m not listening to you?'),
  ('gu ka go. gu yo-gu.','We disagree. We listen to each other.'),
  ('i fi-da.','I’ve changed my mind.'),
  ('i se so-u. u ve se?','I write down your words. Will you check the record?'),
 ],
 'Direction and sky':[
  ('i da di. u da du.','I move left. You move right.'),
  ('i da se-di.','I travel west.'), ('u da se-de.','You travel north.'),
  ('ri he-pe pe le. i be le.','A star gave off light. I see the light.'),
  ('i be le-ri.','I see old light.'), ('i be ze he-pe.','I see three stars.'),
  ('i be zi-zu he-pe.','I see seven stars.'), ('he-re-hi re he-pe-hi.','Earth orbits the Sun.'),
  ('gi bo sa-hu. gi ka ve so.','We hear a distant signal. We have not verified a message.'),
  ('fo, he-wa-do da-pu.','I’m told rain is coming from there.'),
 ],
 'Growth':[
  ('i mi-ke. i mi-ga.','I feel grief. I feel joy.'),
  ('u ti?','Will you stay?'), ('i ti.','I’ll stay.'),
  ('i mi-mu u.','I love you.'), ('i pa-ya u.','I give you a choice.'),
  ('ri i ma-ta u. i vi.','I hurt you. I take responsibility.'),
  ('i vi-la.','I’ll make amends.'), ('i fi-la. i ya-ra.','I learn. I choose again.'),
  ('ru gu la.','We’ll grow, you and I.'),
 ],
}

# A reference can be a person, another animal, an object or an event.
# This page records what the writer could see and hear.
WORDS.update({
 'la-da':'animal', 'la-da-hi':'animal companion', 'li-o-su':'their ear', 'o-su':'their voice',
 'li-ma-su':'their hand or paw', 'li-da-su':'their foot', 'li-e-su':'their eye',
 'no-to':'call softly', 'no-ra':'call again', 'no-da':'call sharply',
 'da-ha':'move away', 'da-hi':'move closer', 'bo-fa':'whether heard is unknown',
 'ba-sa':'notice a signal', 'sa-ye':'visible cue', 'sa-to':'silent cue',
 'bo-ri':'heard before', 'ba-ya':'respond by choice', 'yo-ya':'wait for a reply',
})
SCENES['Another listener']=[
 ('i no-to.','I call softly.'),
 ('be, li-o-su ra.','I see their ear turn.'),
 ('su bo i?','Did they hear me?'),
 ('fa.','I don’t know.'),
 ('be, su da-ha.','I see them move away.'),
 ('i ta. i tu.','I stop. I wait.'),
 ('be, su da-hi.','I see them come closer.'),
 ('i ka ma su. i tu.','I leave them untouched. I wait.'),
]

WORDS.update({
 'li-le':'tongue', 'li-nu':'nose', 'li-ke':'bone', 'li-ka':'tooth',
 'la-pa':'leaf', 'la-da-so':'dog', 'la-da-mi':'cat',
 'me-hi':'small', 'me-ba':'full', 'me-re':'round', 'me-se':'writing surface',
 'me-se-la-de':'paper', 'me-se-le':'screen', 'fu-hu':'unlikely',
 'fu-hu-hu':'absurdly unlikely', 'za-ku':'all · without exception', 'fu-da':'capable of motion',
 'fi-ku-u':'misunderstand you', 'mi-yi':'desire', 'mi-yi-li':'physical desire',
 'yi-ma':'want contact', 'yi-yo':'ready to listen', 'fi-yo':'interpret',
 'so-su':'that message', 'yi-su':'want that', 'mi-so':'how the words felt',
 'fi-ni':'assume', 'go-ya':'agree by choice', 'ya-ka':'decline', 'ya-tu':'defer',
})
MOTION='fu-hu (ru za-ku se-so fu-da).'
ENGLISH='I doubt there’ll ever be a time when all writing can move.'
SCENES['What might be possible']=[
 (MOTION,ENGLISH),
 ('fu-hu-hu (ru za me-se-la-de).','It seems absurdly unlikely that there will be no paper in the future.'),
 ('ru fu he-wa-do.','It might rain later.'),
 ('su fu-da. su ka da.','It can move. It is still.'),
 ('i mi-yi. i ka ve so-u.','I feel desire. I haven’t checked what you meant.'),
 ('ri i yi-su. fu i fi-ku-u.','I wanted that. I may have misunderstood you.'),
 ('u yi-ma?','Do you want contact?'),
 ('ka. i yi-yo.','No. I’m ready to listen.'),
]
WORDS.update({'ri-ru':'still · from then until now', 'ro-ki':'time alone',
              'mi-ni-u':'missing you', 'fi-be-ni':'recognize a reason',
              'fi-be-da':'a sudden insight', 'so-ru':'afterthought', 'se-ru':'postscript',
              'so-da':'correction', 'se-mi':'writing about a feeling'})
SCENES['A thought after the period']=[
 ('i mi-ni u.+ ri-ru i ni ro-ki.','I miss you. P.S. I still need some time alone.'),
 ('i da di.= i da du.','I wrote left by mistake. I’m going right.'),
 ('ri i yi ti. i fi-da. i yi da-pi.','I wanted to stay. I changed my mind. I want to leave.'),
 ('i ti.+ i yo u.','I’ll stay. One more thing, I’m listening.'),
 ('i fi-be-da.','Something just clicked.'),
]

WORDS.update({'ta-ti':'stop and stay there', 'so-ti':'what still stands', 'fi-ye':'reflect',
              'so-na':'an invitation to help', 'se-yo':'written listening',
              'ha-fi':'room to think', 'fi-ru-ku':'imagine another possibility'})
AFTER='i ni ha.+ fi-be-da, ri i mi-fu.+ i mi-ni u.'
SCENES['A thought after the period'].insert(0,(AFTER,'I need space. I just realized I was afraid. I miss you.'))
WORDS.update({'ri-hi':'just before', 'ru-hi':'soon', 'ri-hu':'long ago','ru-hu':'in a distant future',
              'ro-ta':'ending', 'ro-pa':'beginning', 'ro-wa':'tide','ro-ga':'overlap',
              'ro-ti':'an interval', 'ro-he-ri':'yesterday', 'ro-he-ru':'tomorrow',
              'ri-ta':'no longer', 'ru-ka':'not yet', 'ru-i':'my future'})
SCENES['Time and love']=[
 ('ri i mi-mu u.','I loved you.'),('i mi-mu u.','I love you.'),
 ('ru i mi-mu u.','I will love you.'),('ri-ru i mi-mu u.','I still love you.'),
 ('ri i tu ze ro.','I waited three beats.'),('ru i ti zu ro-he.','I’ll stay two days.'),
 ('ri he-pe pe le. ro-hi i be le-ri.','A star gave off light. Now I see old light.'),
 ('ri i yi-ma. ro-hi i ni ha.','I wanted contact then. I need space now.'),
 ('i mi-mu u.+ i ni ki.','I love you. I also need to be alone.'),
]
WORDS.update({'wao':'wow · wonder', 'mi-mu-zi':'first love', 'mi-ga-zi':'first joy',
 'mi-vu-zi':'first confidence', 'mi-ke-zi':'first grief', 'mi-hu-zi':'first awe',
 'yo-zi':'listen for the first time', 'mi-ne-zi':'first curiosity', 'fi-la-yo':'learn to listen',
 'mi-mu-i':'love of self', 'mi-mu-la':'love of life', 'mi-mu-he-re-hi':'love of Earth'})
SCENES['What I learned from you']=[
 ('ri u yo i.','Once, you listened to me.'),
 ('ro-hi i yo su.','Now I listen to someone else.'),
 ('ri i fi-la-yo.','I learned to listen.'),
 ('i fi-ri mi-mu-zi.','I remember my first love.'),
 ('i mi-mu-la.','I love life.'), ('i mi-mu-he-re-hi.','I love Earth.'),
 ('waò.','A quiet wow.'), ('wáô!','WOW!'),
]

# These short, everyday readings also work as standalone examples in the desk.
SCENES['Room and a reply']=[
 ('i ni ha.','I need space.'), ('i mi-ni u.','I miss you.'),
 ('fi-be-da, ri i mi-fu.','I just realized I was afraid.'),
 ('i ni ha.+ i mi-ni u.','I need space. I miss you, too.'),
 ('i ni ki.','I need to be alone.'), ('i tu.','I’ll wait.'),
 ('mi-mu.','Love.'), ('mi-mu-zi.','First love.'),
]
SCENES['Eating together']=[
 ('i ni ni-la.','I need food.'),
 ('i ni-li.','I’m hungry.'),
 ('i ba-ho ni-la.','I smell food.'),
 ('i ya-wa ni-la.','I take a taste of the food.'),
 ('i ba-wa ni-la.','I taste the food.'),
 ('i pa ni-la bu.','I offer you food.'),
 ('u yi ni-la?','Would you like some food?'),
 ('gu wi wa.','You and I drink water.'),
 ('i mi-pa.','I’m grateful.'),
]
SCENES['The animals we love']=[
 ('i mi-mu la-da.','I love animals.'),
 ('i mi-mu la-da-mi.','I love cats.'),
 ('i mi-mu la-da-so.','I love dogs.'),
 ('i be la-da-mi.','I see a cat.'),
 ('be, la-da-mi da-hi.','I see the cat come closer.'),
 ('i bo o-su.','I hear their voice.'),
 ('su yi fa?','What do they want?'),
 ('fa. i tu.','I don’t know. I wait.'),
 ('i mi-ga. su ti.','I’m happy. They stay.'),
]

# H lets the breath through and F narrows it. This is Aru's sound symbolism.
WORDS.update({'mi-hu-mu':'reverence · hold sacred'})
SCENES['Awe, desire and fear']=[
 ('i mi-hu.','I feel awe.'),
 ('i mi-fu.','I’m afraid.'),
 ('i mi-hu-mu su.','I hold that sacred.'),
 ('i mi-hu-mu u.','I hold you sacred.'),
 ('i mi-yi-li.','I feel desire in my body.'),
 ('i mi-yi-li. i mi-hu-mu u. i mi-fu.','I feel desire in my body. I hold you sacred. I’m afraid.'),
 ('i ti. u ni fa?','I’ll stay here. What do you need?'),
 ('i yi-ma. i ni ha.','I want touch. I need space.'),
 ('i ka yi ma.','I don’t want touch.'),
 ('i ta. u ya.','I’ll stop. You choose.'),
]
SCENES['Loneliness and belonging']=[
 ('i mi-ki.','I feel lonely.'), ('i ni fa?','What do I need?'), ('i ni-gu.','I need company.'),
 ('i ni-gu. u yi ti?','I need company. Would you like to stay?'),
 ('i ni ro-ki.','I need time to myself.'), ('i mi-gu.','I feel I belong.'),
]
