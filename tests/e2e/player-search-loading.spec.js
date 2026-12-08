
const { test, expect } = require("@playwright/test");

test("player search displays loading feedback", async ({ page }) => {
    // Simulate a slow but successful player search.
    await page.route("**/search-players?q=Curry", async route => {
        await new Promise(resolve => setTimeout(resolve, 1500));

        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                success: true,
                data: [{
                    id: 3975,
                    name: "Stephen Curry",
                    is_active: true
                }]
            })
        });
    });

    await page.goto("/player-search.html");

    await page.getByTestId("player-search-input").fill("Curry");

    const status = page.getByTestId("player-status");

    // Loading feedback must appear while the request is pending.
    await expect(status).toHaveText("Searching for players...");
    await expect(status).toHaveClass(/searching/);

    // Results appear after the simulated delay.
    await expect(
        page.getByTestId("player-suggestions")
    ).toContainText("Stephen Curry");

    // The spinner must disappear after completion.
    await expect(status).not.toHaveClass(/searching/);
    await expect(status).toContainText("Found 1 matching player");
});
