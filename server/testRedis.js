import { createClient } from "redis";

const client = createClient({
  url: "redis://localhost:6379"
});

client.on("error", (err) => console.log("Redis Error:", err));

async function testRedis() {
  await client.connect();
  console.log("Connected to Redis");

  await client.set("test_key", "Hello Redis");

  const value = await client.get("test_key");
  console.log("Value from Redis:", value);

  await client.quit();
}

testRedis();

