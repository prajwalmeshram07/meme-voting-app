const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const path = require("path");

const app = express();

// parse JSON and form data
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// LOCAL MongoDB
const MONGO_URL = "mongodb://localhost:27017";

let memes;

// connect to MongoDB then start server
MongoClient.connect(MONGO_URL)
  .then(client => {
    const db = client.db("memeVoting");   // database
    memes = db.collection("memes");       // collection
    console.log("✅ MongoDB Connected");

    app.listen(3000, () => {
      console.log("🚀 Server running at http://localhost:3000");
    });
  })
  .catch(err => console.error("MongoDB connection error:", err));

// serve static files from ./public
app.use(express.static(path.join(__dirname, "public")));

// get all memes
app.get("/api/memes", async (req, res) => {
  const data = await memes.find().toArray();
  res.json(data);
});

// leaderboard: memes sorted by likes (votes desc)
app.get("/api/leaderboard", async (req, res) => {
  const data = await memes.find().sort({ votes: -1 }).toArray();
  res.json(data);
});

// like a meme
app.post("/api/vote/:id", async (req, res) => {
  await memes.updateOne(
    { _id: new ObjectId(req.params.id) },
    { $inc: { votes: 1 } }
  );
  res.json({ success: true });
});

// create new meme (name + caption + image URL)
app.post("/api/memes", async (req, res) => {
  const { author, caption, imageUrl } = req.body;
  if (!author || !caption || !imageUrl) {
    return res
      .status(400)
      .json({ success: false, message: "author, caption, imageUrl are required" });
  }

  const result = await memes.insertOne({
    author,
    caption,
    imageUrl,
    votes: 0,
    createdAt: new Date()
  });

  res.json({ success: true, id: result.insertedId });
});

// initialize dataset
app.get("/init", async (req, res) => {
  await memes.deleteMany({});
  await memes.insertMany([
    {
      author: "System",
      caption: "When code works on first try",
      imageUrl: "https://i.imgflip.com/30b1gx.jpg",
      votes: 0
    },
    {
      author: "System",
      caption: "Bug fixed by restarting",
      imageUrl: "https://i.imgflip.com/30b1gx.jpg",
      votes: 0
    },
    {
      author: "System",
      caption: "StackOverflow saves the day",
      imageUrl: "https://i.imgflip.com/1bhk.jpg",
      votes: 0
    }
  ]);
  res.send("Initialized memes. Go to /");
});  