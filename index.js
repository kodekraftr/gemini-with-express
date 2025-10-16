const express = require("express");
const cors = require("cors");
const morgan = require("morgan");

const app = express();
const port = 3000;

app.use(express.json());
app.use(cors());
app.use(morgan("dev"));

app.use("/", async (req, res) => {
  res.json({ message: "working perfectly" });
});

const evaluationRouter = require("./routers/onboarding/evaluationRouter");
app.use("/eval", evaluationRouter);

app.use(async (req, res, next) => {
  next({ status: 404, message: "Url not found" });
});

app.use((err, req, res, next) => {
  res
    .status(err.status || 500)
    .json({ message: err?.message || "some error occured" });
});

app.listen(port, () => {
  console.log(`App listening on port ${port}`);
});
