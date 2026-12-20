import { createStudio } from './models.js';
import { rasterize } from './software.js';
import {writeFileSync} from 'node:fs';
const {scene,pose,items}=createStudio();
const w=2016,h=1794;
let pixels=new Uint8ClampedArray(w*h*4),depth=new Float32Array(w*h);
const t=Number(process.argv[2]||0);
pose(t);rasterize(scene,w,h,pixels,depth);
writeFileSync(process.argv[3]||'studio.rgba',pixels);
