const URL = "https://statfin.stat.fi/PxWeb/api/v1/en/StatFin/synt/12dy.px";
let chart;

// Async function that sends a POST request to finstats (copied basically directly from my Week3 code)
async function getData(url, populationData) {
    try {
        const response = await fetch(url, {
            method: "POST", // A POST request
            headers: {
                "Content-Type": "application/json" // Specifies that we're looking for JSON
            },
            body: JSON.stringify(populationData) // Sends the local data as STRING format
        });
        return await response.json(); // Returns the data in JSON-form back to fillTable()
    }
    catch (error) { // In case something goes wrong
        console.error("An error occured", error);
    }
    
};

async function fillData() {
    // Called at page load, whole country data chart..
    let response = await fetch("population_query2.json");
    let queryJSON = await response.json();
    let data = await getData(URL, queryJSON);
    buildChart(data);
    document.getElementById("submit-data").addEventListener("click", updateChart);
}


function buildChart(data) {
    // Grab the values from the data
    const labels = Object.values(data.dimension.alue_23_20260101.category.label);
    const years = Object.values(data.dimension.timeperiod_y.category.label);
    const values = data.value;
    const chartData = {
        labels: years,
        datasets: [{
            values: values
            }]
    };
    // constructs a chart
    if (!chart) {
        chart = new frappe.Chart("#chart", {
        title: "Finland's population growth 2000-2021",
        data: chartData,
        type: "line",
        height: 450,
        colors: ['#eb5146']
    });
    // Updates the chart instead of creating a new one if it already exists
    } else {
        chart.update(chartData)
    }



}

async function updateChart(event) {
    event.preventDefault();
    // gets the users input
    let input = document.getElementById("input-area").value.toLowerCase();
    if (!input) return;
    console.log(input);

    const response = await fetch(URL);
    const get = await response.json();

    const areas = get.variables[1];

    // The years and municipality codes like KU005...
    const names = areas.valueTexts;
    const municCodes = areas.values;

    let correctCode = null;
    // Loop through the indexes to find a match with users input
    for (let i=0; i<names.length; i++){
        if(names[i].toLowerCase() == input) {
            correctCode = municCodes[i];
            break;
        }
    }

    // Changes the value "SSS" to whatever is the correct municipality's code that the user inputted
    if (correctCode) {
        let response = await fetch("population_query2.json");
        let queryJSON = await response.json();

        queryJSON.query[1].selection.values = [correctCode];
        let municData = await getData(URL, queryJSON);
        buildChart(municData);
    }

    else {
        console.log("Municipality not found, try again.");
    }

}

document.addEventListener("DOMContentLoaded", fillData);
