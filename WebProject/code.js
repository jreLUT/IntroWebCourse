// code.js 
// Includes all functionalities


let chart = null; // Saves the frappe chart
let muniCodeMap = {}; // Maps the municipality names and codes for the charts


// Dropdown used when choosing the metric
const dropdown = document.getElementById('dropdown');

// Listens for the 'change' event when a different value is chosen
dropdown.addEventListener('change', function() {
    const selectedMetric = dropdown.value;
    fetchList(selectedMetric);
});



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

async function loadGEOJSON(populationData, employmentData) {
    console.log(employmentData);
    const URL = "https://geo.stat.fi/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeName=tilastointialueet:kunta4500k&outputFormat=json&srsName=EPSG:4326";
    
    // Initializing the map as Lappeenranta's coordinates
    let map = L.map('map', {minZoom: -3}).setView([61, 28], 2);


    // Load the actual streetmap and the copyright stamp
    let osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap"
    }).addTo(map);

    
    const response = await fetch(URL);
    const data = await response.json();

    let geoJSONLAYER = L.geoJSON(data, {
        weight: 1.5,
        color: '#3478ff',
        onEachFeature: function(feature, layer) {
            return hoverWindow(feature, layer, populationData, employmentData);
        }
    }).addTo(map);

    map.fitBounds(geoJSONLAYER.getBounds());

}

async function fetchPopulationData() {
    const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11ra.px";

    // fetches the local JSON
    const populationResponse = await fetch("population_query.json");
    const populationQuery = await populationResponse.json();
    // Sends the POST request...
    const populationData = await getData(url, populationQuery);

    // Cities and populations
    const municipalities = populationData.dimension.alue_23_20260101.category.label;
    
    const muniCodes = Object.keys(municipalities);
    const municipalityNames = Object.values(municipalities);
    const populationValues = populationData.value;

    // List when searching for a municipality
    const muniSearchList = document.getElementById("municipalities-list");
    // 309 for all the municipalities in Finland
    municipalityNames.slice(1, 309).forEach(municipality => { // For each option (municipality) creates its own element 
        const option = document.createElement('option');
        option.value = municipality;
        muniSearchList.appendChild(option);
    });
    
    // Builds an object from the 2 arrays
    const populationDictionary = {};
    for (let i = 0; i < municipalityNames.length; i++) {
        populationDictionary[municipalityNames[i]] = populationValues[i];
        
        // Maps out the codes globally for the charts
        muniCodeMap[municipalityNames[i]] = muniCodes[i];
    }
    return populationDictionary;
}


async function fetchEmploymentData() {
    const employmentURL = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/tyokay/115b.px";

    const empResponse = await fetch("employment_query.json");
    const employmentData = await empResponse.json();

    const employmentResult = await getData(employmentURL, employmentData);
    const employmentAmounts = employmentResult.value; 
    console.log(employmentResult);

    const municipalities = employmentResult.dimension.alue_23_20250101.category.label;
    const municipalityNames = Object.values(municipalities);


    const employmentDictionary = {};
    for (let i = 0; i < municipalityNames.length; i++) {
        employmentDictionary[municipalityNames[i]] = employmentAmounts[i];
    }
    
    return employmentDictionary;

}

function hoverWindow(feature, layer, populationData, employmentData) {
    if (!feature.properties.name) return;

    const muniName = feature.properties.name; 
    
    const population = populationData[muniName] || "Data not found";
    const employment = employmentData[muniName] || "Data not found";

    // Function for the dynamic popup, so it shows the correct one based on the chosen metric
    layer.bindPopup(function () {
        const currentMetric = dropdown.value; // Katsotaan dropdownin tila NYT
        
        // Pop up HTML (RETURN VALUES ARE AI GENERATED CODE BY ChatGPT), way cleaner than creating each HTML element using code
        if (currentMetric === "Population") {
            return `<div> <strong>${muniName}</strong><br>Population: ${population}<br> 
            <button onclick="showHistory('${muniName}', 'population')" style="margin-top: 5px; cursor: pointer;">Show history</button> </div>`;
        }
        else if (currentMetric === "Employment") {
            return `<div> <strong>${muniName}</strong><br>Employment: ${employment}<br> 
            <button onclick="showHistory('${muniName}', 'employment')" style="margin-top: 5px; cursor: pointer;">Show history</button> </div>`;
        }
    });

    const hoverToggle = document.getElementById("hoverToggle");
    //  Hover effect
    layer.on('mouseover', function () {
        if (hoverToggle.checked) {
            this.openPopup();
        }
    });
}

async function showHistory(muniName, metric) {
    const titleH2 = document.getElementById("chart-title");
    titleH2.innerText = `${muniName} ${metric} growth 1990-2025`;


    let url, historyQueryFile, yearIndex;
    console.log("Searching history for the municipality:", muniName);
    
    // Uses the name to search for the responding code from our global object
    const muniCode = muniCodeMap[muniName];

    if (metric == "population") {
        url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11ra.px";
        historyQueryFile = "history_query.json";
        yearIndex = 1;
    }
    else if (metric == "employment") {
        url = employmentURL = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/tyokay/115b.px";
        historyQueryFile = "employment_history_query.json";
        yearIndex = 4;
    }

    // With muniCode now, we can send a request to statfin to get the data
    const response = await fetch(historyQueryFile);
    const historyQuery = await response.json();
    historyQuery.query[0].selection.values[0] = muniCode;
    const historyData = await getData(url, historyQuery);
    console.log(historyData);

    const years = [];
    const valuesPerYear = [];

    historyData.data.forEach(i => {
        years.push(i.key[yearIndex]);
    });

    historyData.data.forEach(i => {
        valuesPerYear.push(i.values[0]);
    })

    // Using the two arrays we can now draw a frappe chart
    drawChart(muniName, years, valuesPerYear);
    
}

function drawChart(muniName, years, values) {



    const chartData = {
        labels: years,
        datasets: [{
            values: values
            }]
    };

    // constructs a chart
    if (!chart) {
        chart = new frappe.Chart("#chart", {
        title: "Made using frappe",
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

function fetchList(value) {
    console.log("The metric you chose is: " + value);

    if(value == "Population") {
        console.log("Population chosen");
        fetchPopulationData();
    }
    else if(value == "Municipality") {
        console.log("Municipality chosen");
    }
    else if(value == "Employment") {
        console.log("Employment chosen");
        fetchEmploymentData();
    }
    else if (value == "Election results") {
        console.log("Election chosen");
    }
}

function scrollToChart() {
    const chartElement = document.getElementById("chart");
    chartElement.scrollIntoView({
        block: "start"
    });
}

document.addEventListener("DOMContentLoaded", async () => {
    const popData = await fetchPopulationData(); 
    const empData = await fetchEmploymentData();
    await loadGEOJSON(popData, empData);         
});
