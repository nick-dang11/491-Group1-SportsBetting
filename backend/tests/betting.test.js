
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const request = require("supertest");

const app = require("../../server");
const pool = require("../app/db");
const agent = request.agent(app);

const username = `betting_${randomUUID().slice(0, 8)}`;
const email = `${username}@example.com`;
const password = "test-password-123";

// Create and log in as a temporary test user.
test.before(async () => {
    const registration = await agent
        .post("/api/auth/register")
        .send({ username, email, password });

    assert.equal(registration.status, 201);

    const login = await agent
        .post("/api/auth/login")
        .send({ identifier: username, password });

    assert.equal(login.status, 200);
});

// Clean up test records afterward.
test.after(async () => {
    try {
        await pool.query(
            "DELETE FROM user_sessions WHERE user_id IN (SELECT id FROM users WHERE username = $1)",
            [username]
        );
        await pool.query(
            "DELETE FROM users WHERE username = $1",
            [username]
        );
    } finally {
        await pool.end();
    }
});

test("Betting API rejects unauthenticated deposits", async () => {
    const res = await request(app)
        .post("/api/frontend-test-panel/deposit")
        .send({ amount: 20 });

    assert.equal(res.status, 401);
});

test("Deposit and withdrawal update the balance", async () => {
    const deposit = await agent
        .post("/api/frontend-test-panel/deposit")
        .send({ amount: 20 });

    assert.equal(deposit.status, 200);
    assert.equal(deposit.body.balance, 1020);

    const withdrawal = await agent
        .post("/api/frontend-test-panel/withdraw")
        .send({ amount: 20 });

    assert.equal(withdrawal.status, 200);
    assert.equal(withdrawal.body.balance, 1000);
});

test("Deposit rejects negative amounts", async () => {
    const res = await agent
        .post("/api/frontend-test-panel/deposit")
        .send({ amount: -5 });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
});

test("Withdrawal rejects insufficient funds", async () => {
    const res = await agent
        .post("/api/frontend-test-panel/withdraw")
        .send({ amount: 1001 });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Insufficient balance.");
});

test("Mock game rejects identical teams", async () => {
    const res = await agent
        .post("/api/frontend-test-panel/mock-games")
        .send({
            awayTeam: "Los Angeles Lakers",
            homeTeam: "Los Angeles Lakers"
        });

    assert.equal(res.status, 400);
});

test("Mock game accepts different teams", async () => {
    const res = await agent
        .post("/api/frontend-test-panel/mock-games")
        .send({
            awayTeam: "Los Angeles Lakers",
            homeTeam: "Golden State Warriors"
        });

    assert.equal(res.status, 201);
    assert.equal(res.body.game.status, "scheduled");
});

test("Wager rejects insufficient funds", async () => {
    const res = await agent
        .post("/api/frontend-test-panel/bets")
        .send({
            amount: 1001,
            gameType: "mock",
            gameId: "mock-1",
            selection: "Los Angeles Lakers"
        });

    assert.equal(res.status, 400);
    assert.equal(res.body.message, "Insufficient balance.");
});
