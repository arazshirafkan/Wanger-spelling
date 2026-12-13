// UNVERIFIED: written without being able to run a browser. Run: npm i && npx playwright install chromium && npm run e2e
module.exports={testDir:'tests/e2e',use:{baseURL:'http://localhost:8123'},webServer:{command:'npx http-server . -p 8123 -s',url:'http://localhost:8123',reuseExistingServer:true}};
