"""python3 words.py workdir out.json ids: word times of the spoken lines (small.en)"""
import sys,json,subprocess,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small.en',compute_type='int8',cpu_threads=2);D={}
for i in sys.argv[3:]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f"{sys.argv[1]}/v/{i}.mp4",'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    s=m.transcribe(a,language='en',beam_size=2,word_timestamps=True,initial_prompt="A Muslim family talks about the Dajjal, Alhamdulillah, Baba, Hamza, Yusuf, Idris, Surah Al-Kahf, Ludd.")[0]
    D[i]=[[w.word.strip(),round(w.start,2),round(w.end,2)] for x in s for w in x.words]
    json.dump(D,open(sys.argv[2],'w'))
