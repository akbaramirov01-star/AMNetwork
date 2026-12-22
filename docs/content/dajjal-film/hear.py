"""Second listen with a better model and the script's names as a hint: python3 hear.py workdir ids"""
import sys,subprocess,numpy as np
from faster_whisper import WhisperModel
m=WhisperModel('small.en',compute_type='int8',cpu_threads=4)
for i in sys.argv[2:]:
    a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f"{sys.argv[1]}/v/{i}.mp4",'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
    s=list(m.transcribe(a,language='en',beam_size=3,initial_prompt="A Muslim family talks about the Dajjal, Alhamdulillah, Baba, Hamza, Yusuf, Idris, Surah Al-Kahf, Ludd.")[0])
    print(i,'|',' '.join(x.text.strip() for x in s),'|',round(sum(x.avg_logprob for x in s)/max(1,len(s)),2),flush=True)
