import {createServer} from 'node:http';
import sirv from 'sirv';
import {competition} from './competition.js';
const web=sirv('dist',{etag:true,gzip:true});
const api=competition();
const server=createServer((req,res)=>api.handle(req,res,()=>web(req,res)));
server.listen(Number(process.env.PORT||3000),'localhost');
