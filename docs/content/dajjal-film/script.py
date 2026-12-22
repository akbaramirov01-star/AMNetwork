"""Dajjal film, 16:9, target about 12 min. One night, one city, no light.
(id, speaker, place, line, source shown on screen)
Speakers: M Maryam, Y Yusuf, H Hamza, K Khadija, A Grandma Amina, I Uncle Idris, V shop owner.
Places: street (lights on), dark (street, blackout), roof, shop, well, dawn.
Hadith numbers are book:hadith of the fawazahmed0 dataset, texts read on 22 Dec 2026."""
B7131="Sahih al-Bukhari 7131"; B1881="Sahih al-Bukhari 1881"
M134="Sahih Muslim · Book 54, Hadith 134"; M128="Sahih Muslim · Book 54, Hadith 128"
M129="Sahih Muslim · Book 54, Hadith 129"; M311="Sahih Muslim · Book 6, Hadith 311"
M162="Sahih Muslim · Book 5, Hadith 162"; D4319="Sunan Abi Dawud 4319 · Sahih (Al-Albani)"
L=[
(1,"M","street","[excited] Baba, look! He did it again! He told the rain to come... and it came!",""),
(2,"Y","street","[excited] Forty million people are watching him right now. Everyone says he's a miracle!",""),
(3,"M","dark","[scared] What happened? Everything is dark... the whole city!",""),
(4,"Y","dark","[scared] Baba... that man, the rain, the dark... is it him? Is it the Dajjal?",""),
(5,"H","dark","[firm] Stay close to me. Both of you. We are going home. Now!",""),
(6,"H","dark","I don't know who that man is, Yusuf. But I know what the Prophet, peace be upon him, told us about the Dajjal. Tonight, you will hear it.",""),
(7,"A","roof","My father told me this story on a night just like this one. No lights. Only the wind. And I did not sleep until morning.",""),
(8,"M","roof","[doubtful] Grandma, is he real? Or is it just a story to scare children?",""),
(9,"A","roof","Every prophet warned his people about him. Every single one. Nobody warns you like that about a fairy tale.",B7131),
(10,"Y","roof","[whispering] And our Prophet, peace be upon him? What did he say?",""),
(11,"H","roof","He spoke about him one morning. And his companions were so shaken, they felt he was already there... hiding among the palm trees.",M134),
(12,"Y","roof","[scared] Among the trees? As close as that?",""),
(13,"I","roof","[out of breath] The whole district is dark! I climbed nine floors! What... what did I miss?",""),
(14,"M","roof","[gasps] Uncle Idris! You scared us! We're talking about the Dajjal!",""),
(15,"I","roof","[nervous laugh] The Dajjal? In the dark? On a roof? Couldn't you talk about... football?",""),
(16,"K","roof","[smiling] Sit down, Idris. Drink your tea. And listen.",""),
(17,"H","roof","He will come with a garden, and with a fire. And people will run to the garden.",M128),
(18,"Y","roof","[curious] And the fire? What about the fire?",""),
(19,"H","roof","His fire is a garden. And his garden... is fire. Everything he shows you is upside down.",M128),
(20,"M","roof","[realizing] So what looks safe is the trap. And what looks terrifying... is the way out.",""),
(21,"A","roof","That is what the word means. Dajjal. The great deceiver.",""),
(22,"I","roof","[nervous] And how long does he stay? A week? Please, tell me it's a week.",""),
(23,"H","roof","Forty days. But the first day is like a year. The second, like a month. The third, like a week. And the rest, like our days.",M134),
(24,"M","roof","[shocked] One day... as long as a whole year?",""),
(25,"K","roof","And do you know what the companions asked? Not, how do we hide? Not, what will we eat? They asked: how do we pray?",M134),
(26,"H","roof","And he told them: estimate the time. Even on the longest day in history, you do not stop praying.",M134),
(27,"Y","roof","[curious] And how fast does he move, Baba?",""),
(28,"H","roof","Like a cloud driven by the wind. Town, after town, after town.",M134),
(29,"K","roof","[worried] Hamza... the tank is empty. We have no water left.",""),
(30,"H","roof","[firm] Yusuf, bring the lamp. We are going down.",""),
(31,"Y","shop","[scared] Baba, look at all these people... they're fighting for bread!",""),
(32,"H","shop","[firm] Stay right behind me, Yusuf. Do not stop.",""),
(33,"V","shop","[shouting] Water! Ten times the price! Cash only! You want light? You want bread? Pay!",""),
(34,"H","shop","[firm] Brother, there are old people on this street. There are children. Sell it at the real price.",""),
(35,"V","shop","[laughing] The real price? Tonight, I am the one with the light! Whoever wants to drink, does what I say!",""),
(36,"Y","shop","[quietly] He has the water. He has the bread. And everyone does what he says.",""),
(37,"H","dark","Remember this street, Yusuf. The Dajjal will call people to him. And those who follow will get rain, and green fields, and full herds.",M134),
(38,"Y","dark","[worried] And the people who say no to him?",""),
(39,"H","dark","Their land will dry up. Nothing will be left in their hands. And still... they said no.",M134),
(40,"Y","dark","[quietly] Could we do that, Baba? Say no... with nothing left?",""),
(41,"H","dark","That is not a question for that day. That is a question for tonight. Come, there is a well behind the masjid.",""),
(42,"Y","well","[excited] Water! Baba, it's so cold! And it's free!",""),
(43,"H","well","[smiling] Fill them all. First for the neighbours. Then for us.",""),
(44,"Y","well","[thoughtful] That man sold water. And here, Allah gives it for nothing.",""),
(45,"M","roof","[excited] Baba! I found it! That man with the rain... the forecast said rain two days ago! He just read the weather!",""),
(46,"I","roof","[amazed] Forty million people... and nobody checked the weather?",""),
(47,"K","roof","And that was only a man with a phone. Now imagine the real one.",""),
(48,"M","roof","[ashamed] I believed him, Mama. I shared it with everyone.",""),
(49,"K","roof","[warmly] And then you checked. That is what a believer does. Check, before you follow.",""),
(50,"A","roof","The Prophet, peace be upon him, said: whoever hears of the Dajjal, let him stay far away. A man will come to him, sure of his own faith... and end up following him.",D4319),
(51,"Y","roof","[firm] So nobody goes to look at him. Not even to be brave.",""),
(52,"I","roof","[relieved] Good. I was never planning to be brave.",""),
(53,"M","roof","[curious] But how will people know that it's really him?",""),
(54,"H","roof","He is blind in one eye. And between his eyes is written: disbeliever. Every believer will read it. Even the one who cannot read.",B7131+"  ·  "+M129),
(55,"A","roof","[soft laugh] I learned to read when I was fifty. But a word like that... Allah lets the heart read.",""),
(56,"Y","roof","[curious] Is there any place he can't enter?",""),
(57,"H","roof","Two. Makkah, and Madinah. Angels stand in rows, guarding every road.",B1881),
(58,"I","roof","[hurried] Then I am packing my bag. Tonight!",""),
(59,"K","roof","[smiling] You don't have to run, Idris. The Prophet, peace be upon him, left us a protection we can carry.",""),
(60,"H","roof","Whoever learns the first ten verses of Surah Al-Kahf by heart... will be protected from the Dajjal.",M311),
(61,"Y","roof","[surprised] Ten verses? Only ten?",""),
(62,"M","roof","[worried] But there is no internet! How do we even open it?",""),
(63,"Y","roof","[excited] I saved it! On A M network dot I O, in the Quran. Surah Al-Kahf, offline. Look... it opens!",""),
(64,"A","roof","[warmly] Read, my son. Slowly. And I will repeat after you.",""),
(65,"H","roof","And at the end of every prayer, the Prophet, peace be upon him, taught us to ask Allah for refuge from the trial of the Dajjal.",M162),
(66,"I","roof","[quietly] At the end of every prayer. Thirty years I've been saying it... and I never once thought about it.",""),
(67,"Y","roof","[curious] Baba... how does it end? Who stops him?",""),
(68,"H","roof","Isa, the son of Maryam, peace be upon him. Allah will send him down by the white minaret, east of Damascus. He will catch the Dajjal at the gate of Ludd. And it will be over.",M134),
(69,"M","roof","[excited] The lights! Look, the lights are back!",""),
(70,"Y","dawn","I don't want to go down yet. I know four verses already. Six more, Baba!",""),
(71,"H","dawn","Tonight the light came back. One day, a darkness will come that nobody can switch off. Learn the ten verses... before you need them.",M311),
]
# Action shots between the lines: no people, own native sound, each used once.
# (after line, seconds, description)
A=[
(2,5,"whole old city seen from above loses power district by district, lights die in a wave"),
(4,5,"cars brake hard in the dark street, headlights swing through dust, horns"),
(6,5,"dark stairwell, lantern light racing up the walls"),
(9,5,"sandstorm wall rolls over a desert town"),
(11,6,"huge palm grove at dusk bending in violent wind"),
(17,6,"lush green garden with waterfalls, camera flies fast through it"),
(19,6,"the garden's far edge turns out to be a sea of flames"),
(23,6,"sun hangs still over cracked desert, shadows of dunes frozen, heat roar"),
(28,6,"giant storm cloud races over hills and towns, its shadow swallowing the land"),
(37,6,"rain crashes on dry fields, green shoots burst out, goats run bleating"),
(39,6,"field cracks and turns to dust, dry wind tears the last leaves"),
(41,5,"narrow dark lane, lamp light, cat jumps from a wall, generator hum"),
(54,5,"lightning over a black sea, waves smash rocks"),
(57,6,"wide desert road leading to a distant city of light between mountains, wind"),
(63,10,"SCREEN: real amnetwork.io/quran page, Al-Kahf"),
(68,7,"storm breaks above an old stone city with a white minaret, sunlight pours through"),
(69,5,"lights return over the whole city in a wave"),
(71,8,"CARD: amnetwork.io/quran"),
]
# Second pass: extra scenes that bring the film to 12 minutes. Ids 101+ are placed by ORDER below.
X=[
(101,"I","dark","[shouting] Hamza! Is that you? The traffic lights are dead! Go up, go up, I'll find my way!",""),
(102,"K","roof","[relieved] Alhamdulillah, you're home. Come, sit. I lit the lantern.",""),
(103,"M","roof","[worried] My phone says the same thing everywhere. Everyone is asking: is this the end?",""),
(104,"A","roof","People always ask that when the lights go out. Nobody asks it when the lights are on.",""),
(105,"H","roof","He will come out between Syria and Iraq, and spread corruption right and left. And the Prophet, peace be upon him, called out to us: servants of Allah... stay firm!",M134),
(106,"Y","roof","[whispering, amazed] He was talking... to us, Baba?",""),
(107,"H","roof","To whoever is alive on that day. He said: if he comes while I am among you, I will stand against him for you. And if I am not... then each man must defend himself.",M134),
(108,"M","roof","[quietly] So on that day... nobody can do it for me.",""),
(109,"K","roof","But he did not leave us alone. He said: Allah will take care of every Muslim after me.",M134),
(110,"H","roof","He will have two rivers. One looks like clear water. The other looks like burning fire. Go to the fire, close your eyes, lower your head... and drink. It is cool water.",M129),
(111,"Y","roof","[scared] Drink... from fire? Baba, I would run away!",""),
(112,"K","roof","That is why you must trust the words of the Prophet, peace be upon him, more than your own eyes.",""),
(113,"H","dark","He will even walk through an empty wasteland and say: bring out your treasures. And the treasures will follow him like a swarm of bees.",M134),
(114,"Y","dark","[quietly] Everybody would follow the gold...",""),
(115,"Y","well","[calling] Water! Free water! Come, aunty, take this one first!",""),
(116,"I","roof","[surprised] You gave away half the water? And what about us?",""),
(117,"H","roof","[smiling] There was a man downstairs who kept everything for himself, Idris. I did not like how he looked.",""),
]
AX=[
(101,5,"motorbikes and cars jammed at a dead crossroads at night, horns, dust in headlights"),
(105,6,"war-torn empty desert highway at sunset, tumbling dust, distant thunderless wind, birds fleeing"),
(107,6,"lone old fortress on a cliff hit by a sea storm, waves climbing the walls"),
(110,7,"two rivers side by side in a black valley: one clear water, one flowing flames"),
(113,6,"gold coins burst out of empty wasteland and pour through the sand like a swarm"),
(24,5,"stars wheel over a silent mountain, time-lapse, night insects and wind"),
(30,5,"lantern swings down a spiral stone staircase, footsteps echo"),
(43,5,"clear water overflows a metal bucket at an old stone well by lamp light"),
(50,5,"flock of birds explodes from trees, warning calls, dusk"),
(65,5,"empty masjid hall at night, lanterns, curtains moving in the wind, rain on the roof"),
]
ORDER=([1,2,3,4,101,5,6,102,103,104]+list(range(7,13))+[105,106,107,108,109]+list(range(13,20))+[110,111,112,20]
 +list(range(21,38))+[38,39,113,114,40,41,42,43,44,115,116,117]+list(range(45,72)))
ALL={l[0]:l for l in L+X}
if __name__=="__main__":
    import re
    assert sorted(ORDER)==sorted(ALL) and len(set(ORDER))==len(ORDER)
    w=sum(len(re.sub(r"\[.*?\]","",l[3]).split()) for l in ALL.values())
    c=sum(len(l[3]) for l in ALL.values()); act=sum(a[1] for a in A+AX)
    sp=w/2.45
    print("lines",len(ALL),"words",w,"chars",c,"speech ~%.0f s"%sp,"action",act,"s; film ~%.1f min"%((sp+len(ALL)*0.55+act)/60))
