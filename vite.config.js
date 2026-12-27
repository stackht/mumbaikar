async function install(server){
 const {competition}=await import('./competition.js');
 const league=competition();
 server.middlewares.use(league.handle);
 server.httpServer?.once('close',league.close);
}
export default {plugins:[{name:'mumbaikar-league',configureServer:install,configurePreviewServer:install}]};
