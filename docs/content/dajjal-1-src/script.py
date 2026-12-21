# Dajjal long #1 — final voice script. Speakers: N = narrator (Hamza voice), H = Hamza, Y = Yusuf.
import json, sys
HAMZA = "b85e6fca-cab6-481c-b3da-21255d613a93"
YUSUF = "b2d57a9e-d801-4b58-9e7c-5ede83d8533f"

L = [
# ---- 0 cold open
("N00", "N", "One day, the sun will rise... and it will not set. Not for an hour. Not for a day. For something like a year."),
("N01", "N", "And on that morning, a man will already be walking the earth. A man that every prophet warned his people about."),
("N02", "N", "Allah's Messenger, peace be upon him, said: No prophet was sent, except that he warned his people about the one-eyed liar."),
("N03", "N", "From Nuh, peace be upon him, to the last of the prophets. Every single one. So what is so dangerous about one man... that every nation, for thousands of years, had to be warned?"),
("N04", "N", "This is the story of the Dajjal. His forty days. And the one thing that will protect you from him."),
# ---- 1 palm trees
("N10", "N", "One morning in Madinah, the Prophet, peace be upon him, spoke about the Dajjal. He spoke so seriously, and in such detail, that the companions felt he could be hiding right there... among the palm trees at the edge of the city."),
("N11", "N", "An-Nawwas ibn Sam'an was there. When they came back in the evening, the Prophet saw the fear on their faces, and asked: What is the matter with you?"),
("N12", "N", "They told him. And he said: If he comes while I am among you, I will argue against him for you. But if he comes when I am not among you... then each man must defend himself. And Allah will take care of every Muslim on my behalf."),
("N13", "N", "Each man must defend himself. Not a government. Not a famous speaker on a screen. You. So how would you even recognise him? The Prophet did not leave us guessing."),
# ---- 2 one eye
("N20", "N", "He said: He is blind in one eye. And your Lord is not one-eyed. And between his eyes is written: Kafir. Disbeliever."),
("N21", "N", "And in another narration: every believer will read it. Whether he can read... or not."),
("N22", "N", "Think about that. A man who cannot read a single letter will read that word. And a brilliant man without faith may not see it at all. So the test was never about the eyes. It is about the heart."),
("Y23", "Y", "Baba... if it's written on his face, why would anyone follow him?"),
("H24", "H", "Because of what he brings with him, Yusuf. Listen."),
# ---- 3 forty days
("N30", "N", "The companions asked: Messenger of Allah, how long will he stay on the earth?"),
("N31", "N", "He said: Forty days."),
("N32", "N", "One day like a year. One day like a month. One day like a week. And the rest of his days, like your days."),
("N33", "N", "Imagine it. The sun stops in the sky. Your phone says Tuesday. Then Wednesday. Then next month. And the light does not move."),
("N34", "N", "And the companions did not ask how to escape. Their first question was this."),
("Y35", "Y", "Then how do we pray?"),
("N36", "N", "They asked: Messenger of Allah, will the prayers of one day be enough for that day which is like a year? He said: No. Estimate the time... and pray."),
("N37", "N", "Even on the strangest day the world will ever see, the prayer does not stop. Then they asked him one more question. And his answer is something no one in the seventh century could have pictured."),
# ---- 4 clouds
("N40", "N", "How fast will he move across the earth? He said: Like rain clouds, driven by the wind."),
("N41", "N", "No horse, no camel, no ship of that time could do that. Today, one video can cross the whole planet before your tea gets cold. That is only an interpretation. And Allah knows best."),
("N42", "N", "He will enter every town on the earth..."),
("N43", "N", "...except two."),
("N44", "N", "The Prophet, peace be upon him, said: There will be no town which the Dajjal will not enter, except Makkah and Madinah. And at every road into them, angels will stand in rows, guarding them."),
("N45", "N", "So if he reaches almost everywhere... what does he do when he arrives?"),
# ---- 5 rain and drought
("N50", "N", "He will come to a people and call them, and they will believe in him. So he will command the sky, and it will rain. The earth will grow crops. And in the evening, their animals will come home fatter than ever, full of milk."),
("N51", "N", "Then he will come to another people, and call them. And they will refuse him. He will leave them... and they will wake up in drought, with nothing left of their wealth."),
("N52", "N", "Read it slowly. The ones who refused him did not become rich. They became poor. Faith did not look like the winning side."),
("N53", "N", "Now imagine your children are hungry. On one side, a green field. On the other side, the truth. What would you choose?"),
("Y54", "Y", "But Baba... if he can make it rain, how do we know he's lying?"),
("H55", "H", "Because the Prophet told us what to look at. Not his rain. His fire."),
# ---- 6 fire and garden
("N60", "N", "He said, peace be upon him: He will have with him a garden and a fire. But his fire is a garden... and his garden is fire."),
("N61", "N", "And in another narration: two rivers. One looks like clear water. One looks like burning fire. Whoever reaches him should go to the one that looks like fire, close his eyes, lower his head and drink. Because it is cool water."),
("N62", "N", "Everything he offers that looks like paradise... is the punishment. Everything he threatens you with... is the way out."),
("N63", "N", "Allah knows best, but we already live with small versions of this test. The loan with interest that looks like freedom. The shortcut that looks smart. The prayer that looks like a waste of time when the meeting runs late."),
("N64", "N", "So how do you protect your heart from something that looks exactly like what you want? The Prophet gave us one answer. And you can start it tonight."),
# ---- 7 protection
("N70", "N", "He said: Whoever learns by heart the first ten verses of Surah Al-Kahf will be protected from the Dajjal."),
("N71", "N", "Ten verses. A cave. A few young men who left everything for their faith... and Allah protected them, while the world outside went on without them."),
("N72", "N", "And in the long hadith of An-Nawwas, he said: Whoever of you lives to see him, let him recite over him the opening verses of Surah Al-Kahf. Then he said: O servant of Allah... hold on to the truth."),
# ---- 8 end of the liar
("N80", "N", "And how does it end? Not with his victory."),
("N81", "N", "Allah will send Isa, the son of Maryam, peace be upon him. He will descend at the white minaret, on the eastern side of Damascus. And he will search for the Dajjal, until he catches him at the gate of Ludd... and kills him."),
("N82", "N", "Forty days. That is all the liar gets. Every prophet warned about him. And every one of those warnings ends the same way. The truth wins."),
# ---- 9 rooftop ending
("Y90", "Y", "So what do we do now, Baba?"),
("H91", "H", "We don't sit and wait for him. We learn the first ten verses of Al-Kahf by heart. You and me."),
("H92", "H", "And we practise choosing the truth when it costs us something... while the tests are still small."),
("N93", "N", "No one knows when he will come. The Prophet, peace be upon him, did not give us a date. He told us what to do. Start this Friday."),
]

if __name__ == "__main__":
    reqs = []
    for i, (k, s, t) in enumerate(L):
        v = YUSUF if s == "Y" else HAMZA
        reqs.append({"index": i, "params": {"model": "elevenlabs_v4", "prompt": t,
            "dialogue": [{"text": t, "voice_type": "element", "voice_id": v}]}})
    json.dump(reqs, open(sys.argv[1], "w"), indent=0)
    print(len(L), "lines,", sum(len(t) for _, _, t in L), "chars")
