// Retrieve model evaluation results from the backend.
async function loadModelMetrics() {

    const status = document.getElementById("status-message");

    try {
        const response = await fetch("/models/metrics", {
            credentials: "same-origin",
            cache: "no-store"
        });

        // Check whether the user is logged in.
        if (response.status === 401) {
    document.getElementById("approved-model").textContent =
        "Login required";

    status.textContent =
        "Please log in to view model performance.";

    return;
}

        if (response.status === 404) {
            status.textContent = "No model metrics are available yet.";
            return;
        }

        if (!response.ok) {
            throw new Error("Unable to retrieve model metrics.");
        }

        const data = await response.json();

        // Display the approved model.
        document.getElementById("approved-model").textContent =
            data.approved_model_version || "No approved model";

        // Only include models with evaluation metrics.
        const models = data.models.filter(model => model.metrics);

        if (models.length === 0) {
            status.textContent = "No evaluation results available.";
            return;
        }

        displayMetricsTable(models);

        // Generate the three charts.
        createChart("error-chart", models, ["MAE", "RMSE"]);
        createChart("r2-chart", models, ["R2"]);
        createChart("sample-chart", models, ["n"]);

        status.textContent = "Model performance data loaded successfully.";

    } catch (error) {
        console.error(error);
        status.textContent = "Unable to load model performance data.";
    }
}


// Display model evaluation metrics in a table.
function displayMetricsTable(models) {

    const table = document.getElementById("metrics-table");

    table.replaceChildren();

    models.forEach(model => {

        const row = document.createElement("tr");

        const values = [
            model.model_version,
            model.status,
            model.metrics.MAE,
            model.metrics.RMSE,
            model.metrics.R2,
            model.metrics.n
        ];

        values.forEach(value => {
            const cell = document.createElement("td");
            cell.textContent = value ?? "N/A";
            row.appendChild(cell);
        });

        table.appendChild(row);
    });
}


// Generate charts using native JavaScript and CSS.
function createChart(containerId, models, metrics) {

    const container = document.getElementById(containerId);

    container.replaceChildren();

    const values = models
        .flatMap(model => metrics.map(metric => model.metrics[metric]))
        .filter(Number.isFinite);

    const maximum = Math.max(1, ...values.map(Math.abs));

    models.forEach(model => {

        const group = document.createElement("div");
        group.className = "chart-group";

        const title = document.createElement("strong");
        title.textContent = model.model_version;

        group.appendChild(title);

        metrics.forEach(metric => {

            const value = model.metrics[metric];

            const label = document.createElement("p");
            label.textContent = `${metric}: ${value ?? "N/A"}`;

            group.appendChild(label);

            if (!Number.isFinite(value)) {
                return;
            }

            const track = document.createElement("div");
            track.className = "chart-track";

            const bar = document.createElement("div");

            bar.className = `chart-bar metric-${metric.toLowerCase()}`;

            if (value < 0) {
                bar.classList.add("negative-value");
            }

            bar.style.width =
                `${Math.abs(value) / maximum * 100}%`;

            track.appendChild(bar);
            group.appendChild(track);

        });

        container.appendChild(group);
    });
}


// Load the dashboard when the page is ready.
document.addEventListener("DOMContentLoaded", loadModelMetrics);