import {defineConfig,devices} from '@playwright/test';
export default defineConfig({
 testDir:'./e2e',fullyParallel:true,workers:2,retries:0,timeout:120000,
 use:{...devices['Desktop Chrome'],baseURL:'http://localhost:3100',serviceWorkers:'allow',trace:'retain-on-failure'},
 webServer:{command:'npm run start -- --port 3100',url:'http://localhost:3100',timeout:120000,reuseExistingServer:!process.env.CI},
 reporter:[['list'],['html',{open:'never'}]]
});
