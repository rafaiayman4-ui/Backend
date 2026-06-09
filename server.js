import 'dotenv/config';
import app from './src/app.js';
import { initFirebase } from './src/utils/notifications.js';
import { initCron } from './src/utils/cron.js';
import { connectMongo } from './src/config/db.js';

initFirebase();
initCron();
connectMongo();

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    message: "API working fine"
  });
});