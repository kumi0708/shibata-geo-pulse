import { describe,it,expect } from 'vitest';
import { summarize,numericFields,detectHeight } from '../src/processing/statistics';
import type { GeoFeature } from '../src/types/dataset';
describe('statistics',()=>{it('excludes missing and non-finite values',()=>{expect(summarize([3,null,1,Number.NaN,2])).toEqual({count:3,missing:2,min:1,max:3,mean:2,median:2,sum:6})});it('discovers numeric fields without inventing heights',()=>{const features=[{type:'Feature',geometry:{type:'Point',coordinates:[139,37]},properties:{height:12,usage:'home'}},{type:'Feature',geometry:{type:'Point',coordinates:[139,37]},properties:{height:null}}] as GeoFeature[];const fields=numericFields(features);expect(fields[0].missing).toBe(1);expect(detectHeight(fields)).toBe('height')})});
