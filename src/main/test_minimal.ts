import { app } from 'electron'
console.log('typeof app:', typeof app)
app.whenReady().then(() => { app.quit() })
