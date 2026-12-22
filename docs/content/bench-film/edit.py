"""Edit of "There Was No Work": which shot goes where, titles, ambience per place."""
NAME="family-film"
SKIP={};START={}
CLEAN={32,37,43,45,66,71}   # clean voice file instead of the clip voice
# line -> (shot, start phrase, seconds or None = to the end of the line, tail after the voice, phrase to come back on)
OVER={42:(1042,"every prophet",None,1.2,None),47:(1047,"and will provide",None,1.4,None),76:(2076,"he told us",None,1.0,None),77:(1077,"with hardship",3.6,0,None),39:(1039,"four coins",3.0,0,None),20:(2020,"baba look",0.01,0,None)}
del OVER[20]
BEFORE={5:[(1007,0,9)],8:[(1009,0,4.2)],20:[(2020,0,9)],33:[(1033,0,4.4)],54:[(1053,0,9)],69:[(1068,0,9)]}
AFTER={1:[(1001,0,3.6)],2:[(1004,0,9)],4:[(2017,0,9)],7:[(2007,0,9)],13:[(2013,0,9)],16:[(1013,0,9)],18:[(1018,0,9)],25:[(1025,0,9)],27:[(1027,0,9)],56:[(2055,0.8,9)],64:[(2062,0,9)],72:[(2072,0,9)],74:[(1074,0,9)]}
TITLE={2017:"THERE WAS NO WORK",1007:"TWO WEEKS EARLIER",1042:"EVERY PROPHET HERDED SHEEP",1047:"FROM WHERE HE DOES NOT EXPECT",1077:"WITH HARDSHIP COMES EASE",1053:"THE NEXT MORNING"}
HARD={1001}                      # hard cut instead of a soft one
NOBED=set();MUTE={1027};HP={26,1077};REPL={1053:"bench"}
SHOTBED={1001:"bus",1004:"bench",2017:"bench",1027:"bench",1007:"office",2007:"office",1009:"car",1013:"bench",1033:"night",1053:"bench",1042:"bench",1047:"bench",1077:"bench",1068:"bakery"}
CARD={80:(9001,0,0.4,3.2,"dinner")}
NOLABEL=()
BEDS={"bus":["bus"],"bench":["bench"],"office":["office"],"car":["car"],"kitchen":["kitchen"],"masjid":["masjid"],"dinner":["dinner"],"table":["dinner"],"home":["home"],"night":["roof7","crickets"],"hall":["crickets"],"kids":["roof8"],"grandma":["grandma"],"bakery":["bakery"]}
BOOST={"bus":2}   # dB louder bed for a place
