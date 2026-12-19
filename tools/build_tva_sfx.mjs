import fs from 'node:fs/promises';
import {cues,wavBytes} from '../life-reset/time/tva-kit/sound-bank.mjs';
const dir=new URL('../life-reset/time/tva-kit/sfx/',import.meta.url);await fs.mkdir(dir,{recursive:true});for(const name of Object.keys(cues))await fs.writeFile(new URL(name+'.wav',dir),wavBytes(name));console.log('Built '+Object.keys(cues).length+' original mono 24kHz PCM UI cues');
