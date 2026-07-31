// Main.js file, contains the functions for fetching the data, creating the charts and handling the search bar and dropdown menu etc.


// Global variables availabe for all the files
// For the map and the charts (Couldn't figure out a better way than this and the file's already very long. too long probably.)
let geoJSONLAYER = null;
let popData = null;
let empData = null;

let chart = null; // Saves the frappe chart
let muniCodeMap = {}; // Maps the municipality names and codes for the charts

let map = null; // Saves the map object
let municipalityLayers = {}; // Saves the layers for each municipality to zoom in when searched



// Function to show the history of the municipality (AI was used to help with the logic of this function. Such as the dictionary and arary for the years and values.) The large majority is completely written by me.
// USES TWO DIFFERENT QUERIES FOR POPULATION AND EMPLOYMENT
// Population data shows years 1990-2025, Employment data shows years 1990-2024, there was no data for 2025 employment yet. And leaving 2025 population out seems stupid.

// NOTE: Some municipalities (mainly Swedish speaking coastal municipalities such as Raseborg, Pargas, Kimitoön, Kristinestad, Nykarleby and Närpes) return an error or Data not found.
// This is due to how their names are in the query are in Swedish, but in Finnish on the map... 
async function showHistory(muniName, metric) {
    const titleH2 = document.getElementById("chart-title");
    const muniCode = muniCodeMap[muniName];

    // Each metric has its own data source and query, so we need to handle them separately
    if (metric === "population") {
        titleH2.innerText = `${muniName} population growth 1990-2025`;
        const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11ra.px";
        
        // Searches population data
        const response = await fetch("data/history_query.json");
        const historyQuery = await response.json();
        historyQuery.query[0].selection.values[0] = muniCode;
        
        const historyData = await getData(url, historyQuery);
        if (!historyData) {
            alert("History data is not available for this municipality (Swedish name in the query breaks the search).");
            return;
        }
        const years = [];
        const valuesPerYear = [];

        // Population data has the year in index 1
        historyData.data.forEach(i => {
            years.push(i.key[1]);
            valuesPerYear.push(i.values[0]);
        });
        //Draws the chart with the fetched data
        drawChart(muniName, years, valuesPerYear, "Population");
    }



    else if (metric === "employment") {
        titleH2.innerText = `${muniName} employment % 1990-2024`;
        
        // We need both population and employment data to calculate the emp % (maybe not too efficient, but it works ik)
        const popUrl = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11ra.px";
        const popResponse = await fetch("data/history_query.json");
        const popQuery = await popResponse.json();
        popQuery.query[0].selection.values[0] = muniCode;
        const popHistoryData = await getData(popUrl, popQuery);
        
        // Dictionary to store population by year
        const popByYear = {};
        popHistoryData.data.forEach(item => {
            popByYear[item.key[1]] = item.values[0]; 
        });

        // Employment data..
        const empUrl = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/tyokay/115b.px";
        const empResponse = await fetch("data/employment_history_query.json");
        const empQuery = await empResponse.json();
        empQuery.query[0].selection.values[0] = muniCode;
        const empHistoryData = await getData(empUrl, empQuery);

        if (!empHistoryData) { // Still couldn't figure out why this alert doesn't work but the population one does.. But neither works with the Swedish names.
            alert("Employment history is not available for this municipality as the Swedish name in the query breaks the search.");
            return;
        }
        const years = [];
        const percentages = [];
        
        // Employment data has the year in index 4 for some reason -> use index 4 and index 0 to get the employment value
        empHistoryData.data.forEach(item => {
            const year = item.key[4];
            const empValue = item.values[0];
            const popValue = popByYear[year]; // Gets the population for the same year from the dictionary
            console.log(item.key);
            
            // If both values exist then calculate the percentage
            if (popValue) {
                years.push(year);
                const percentage = ((empValue / popValue) * 100).toFixed(1); // Divide -> multiply by 100 -> round to 1 decimal point
                percentages.push(percentage); // Push the percentage to the array
            }
        });
        
        // Draws the chart with the calculated percentages
        drawChart(muniName, years, percentages, "Employment %");
    }
}

// Function to draw the chart with the fetched data
function drawChart(muniName, years, values, datasetName) {
    const chartData = {
        labels: years,
        datasets: [{
            name: datasetName, // DatasetName contains either "Population" or "Employment %" depending on the metric
            values: values // Values contains the actual data for the chart
        }]
    };

    // Constructs a chart
    if (!chart) {
        chart = new frappe.Chart("#chart", {
        data: chartData,
        type: "line",
        height: 350,
        colors: ['#eb5146']
    });
    scrollToChart();

    // Updates the chart instead of creating a new one if it already exists
    } else {
        chart.update(chartData);
        scrollToChart();
    }
}


// Function to scroll to automatically to chart when "Show history" button is clicked
function scrollToChart() {
    const chartElement = document.getElementById("chart");
    chartElement.scrollIntoView({
        block: "start"
    });
}


// Dropdown used when choosing the metric
const dropdown = document.getElementById('dropdown');
// Listens for the 'change' event when a different value is chosen
dropdown.addEventListener('change', function() {
    const selectedMetric = dropdown.value;
    if (geoJSONLAYER && popData && empData) {
        geoJSONLAYER.setStyle(feature => getStyle(feature, popData, empData));
    }
});


// for the search bar, when a search is made it zooms to the municipality on the map and opens the popup
const form = document.getElementById("search-form");
form.addEventListener("submit", function(event) {
    event.preventDefault(); // Prevents the submit button from refreshing the page

    // Remove extra spaces and make the first letter always uppercase for the search to work - not case sensitive
    const inputMunic = document.getElementById("input-munic").value.trim().toLowerCase();
    const munic = inputMunic.charAt(0).toUpperCase() + inputMunic.slice(1); // Capitalizes the first letter of the municipality name
    const layer = municipalityLayers[munic]; // Gets the layer for the searched municipality

    if (!layer) return;

    // Zooms to the municipality smoothly and opens the popup
    document.getElementById("map").scrollIntoView({
        behavior: "smooth"
    });
    map.fitBounds(layer.getBounds());

    // Delays opening the popup by 0.5sec to make sure the map has zoomed in first
    setTimeout(() => {
        layer.openPopup();
    }, 500);
});


// Function for the download button, downloads the chart as an SVG image
const downloadButton = document.getElementById("download-button");
downloadButton.addEventListener("click", function() {
    if (chart) {
        chart.export(); // Frappe Charts own function that downloads the chart as an image
    }
});


// Function for the dark mode toggle checkbox
const darkModeToggle = document.getElementById('darkModeToggle');
darkModeToggle.addEventListener('change', function() {
    const body = document.getElementById('body');
    if (this.checked) {
        body.setAttribute('data-bs-theme', 'dark');
    } else {
        body.setAttribute('data-bs-theme', 'light');
    }
});

// Loads the map and fetches the data immediately on page load
document.addEventListener("DOMContentLoaded", async () => {
    popData = await fetchPopulationData(); 
    empData = await fetchEmploymentData();
    await loadGEOJSON(popData, empData);   
});

// EOF