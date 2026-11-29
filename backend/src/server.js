require("dotenv").config();

const app = require("./app");

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error("A secure JWT_SECRET is required.");
}

app.listen(PORT, () => {
  console.log(`Sweety API running on port ${PORT}`);
});
