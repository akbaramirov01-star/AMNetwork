"""Edit of "They Are Digging": which shot goes where, titles, ambience per place."""
NAME="wall-film"
SKIP={};START={}
CLEAN={7,11,13,14,16,31,43,48,62,65}
OVER={12:(1012,"one day",None,0.8,None),14:(1014,"they spread",None,2.2,None),18:(1018,"and they filled",None,2.0,None),19:(1019,"until the iron",None,1.2,None),20:(1020,"they could not",None,1.0,None),26:(1026,"today a hole",None,1.2,None),
30:(1030,"every day",5.2,0,None),32:(1032,"the wall is",None,1.6,None),34:(1034,"the hole",None,2.6,None),41:(1041,"and they will",None,1.8,None),42:(1042,"will drink",None,0.8,None),45:(1045,"take my",None,1.8,None),49:(1049,"insects",None,0.8,None),52:(1052,"and it will",None,1.8,None),53:(1053,"one pomegranate",None,1.4,None)}
BEFORE={11:[(2010,0,9)]}
AFTER={2:[(1002,0,9)],3:[(2004,0,9)],5:[(1005,0,9)],22:[(2022,0,9)],29:[(1029,0,9)],35:[(1035,0,9)],38:[(2038,0,9)],55:[(2055,1.3,9)],56:[(1056,0,9)],60:[(2060,0,9),(1060,0,9)],67:[(1067,0,9)]}
TITLE={1002:"THEY ARE DIGGING",1012:"BETWEEN TWO MOUNTAINS",1014:"GOG AND MAGOG",1018:"BLOCKS OF IRON",1019:"MOLTEN COPPER",1026:"A HOLE IN THE WALL",1034:"…THE HOLE IS STILL OPEN",1041:"FROM EVERY SLOPE",1045:"TAKE MY SERVANTS TO THE MOUNTAIN",1049:"BY THE MORNING",1052:"LIKE A MIRROR"}
HARD={1002,1035,2055}
NOBED={1012,1014,1018,1019,1020,1029,1041,1042,1049,1052,1053}
MUTE=set();HP=set();REPL={}
SHOTBED={1002:"van",2004:"tunnel",1005:"wall",2010:"tunnel",1056:"wall",2060:"hole",1060:"out",1067:"out",1035:"tunnel",2038:"dark"}
CARD={39:(9001,0,0.5,0.7,"dark"),69:(9002,0,0.4,2.6,"out")}
NOLABEL=(9002,)
BEDS={"van":["van"],"tunnel":["tunnel","drip"],"wall":["knock"],"dark":["drip","dark"],"hole":["site"],"out":["out"]}
BOOST={"van":5}   # dB louder bed for a place
