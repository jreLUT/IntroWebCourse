// Map.js file, contains the functions for creating the map and the hover effect on the municipalities...

// Function to load the geoJSON data and create the map
async function loadGEOJSON(populationData, employmentData) {
    console.log(employmentData);
    const URL = "https://geo.stat.fi/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeName=tilastointialueet:kunta4500k&outputFormat=json&srsName=EPSG:4326";
    
    // Initializing the map
    map = L.map('map', {minZoom: -3}).setView([61, 28], 2);


    // Load the actual streetmap and the copyright stamp
    let osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap"
    }).addTo(map);

    
    const response = await fetch(URL);
    const data = await response.json();

    // Creates a geoJSON layer with the fetched data and adds it to the map
    geoJSONLAYER = L.geoJSON(data, {
        weight: 1.5,
        color: 'white',
        style: feature => getStyle(feature, populationData, employmentData),
        onEachFeature: function(feature, layer) {
            municipalityLayers[feature.properties.name] = layer; // saves the layer for each municipality in the dictionary
            return hoverWindow(feature, layer, populationData, employmentData);
        }
    }).addTo(map);

    map.fitBounds(geoJSONLAYER.getBounds());

}



// Function for the hover effect on the map, shows a popup with the municipality name and the chosen metric
function hoverWindow(feature, layer, populationData, employmentData) {
    if (!feature.properties.name) return;

    const muniName = feature.properties.name; 
    
    // Gets the population and employment data for the municipality based on the name. Data not foudn mostly for swedish names..
    const population = populationData[muniName] || "Data not found";
    const employment = employmentData[muniName] || "Data not found";

    // Function for the dynamic popup, so it shows the correct one based on the chosen metric
    layer.bindPopup(function () {
        const currentMetric = dropdown.value;
        
        // Pop up HTML (RETURN VALUES ARE AI GENERATED CODE BY ChatGPT), way cleaner than creating each HTML element using code
        // Edit: The returns values changed a few times but the base is still made by AI.
        if (currentMetric === "Population") {
            return `<div> <strong>${muniName}</strong><br>Population (2024): ${population}<br> 
            <button onclick="showHistory('${muniName}', 'population')" style="margin-top: 5px; cursor: pointer;">Show history</button> </div>`;
        }
        else if (currentMetric === "Employment") {
            if (population !== "Data not found" && employment !== "Data not found") {
                const percentage = ((employment / population) * 100).toFixed(1); // .toFixed(1) leaves 1 decimal point
                employmentText = `${employment} (${percentage} %)`;
            }
            return `<div> <strong>${muniName}</strong><br>Employment (2024): ${employmentText}<br> 
            <button onclick="showHistory('${muniName}', 'employment')" style="margin-top: 5px; cursor: pointer;">Show history</button> </div>`;
        }
    });

    // Checkbox for disabling the hover popup
    const hoverToggle = document.getElementById("hoverToggle");
    //  Hover effect
    layer.on('mouseover', function () {
        if (hoverToggle.checked) {
            this.openPopup();
        }
    });
}

// Style functions for the map, based on the chosen metric
function getStyle(feature, populationData, employmentData) {

    const municipality = feature.properties.name;
    if (dropdown.value === "Population") {
        return {
            color: "#3478ff",
            weight: 1.5,
            fillOpacity: 0.7,
            fillColor: getPopulationColor(populationData[municipality])
        };

    } else if (dropdown.value === "Employment") {
        const population = populationData[municipality];
        const employment = employmentData[municipality];
        const percentage = (employment / population) * 100;

        // If no found data, return the default style. For example the new municipalities and coastal ones whose names were in Swedish...(caused issues)
        return {
            color: "#3478ff",
            weight: 1.5,
            fillOpacity: 0.7,
            fillColor: getEmploymentColor(percentage)
        };
    }
}


// Colors for populations, mostly red, dark red, brown..
function getPopulationColor(population) {
    if (population > 200000) return "#67000d";
    if (population > 100000) return "#a50f15";
    if (population > 50000) return "#cb181d";
    if (population > 20000) return "#ef3b2c";
    if (population > 10000) return "#fb6a4a";
    return "#fcae91";
}



// Colors for employment percentages, shades of blue
function getEmploymentColor(percent) {
    if (percent >= 50) return "#084594";
    if (percent >= 45) return "#2171b5"; 
    if (percent >= 40) return "#4292c6"; 
    if (percent >= 35) return "#6baed6"; 
    if (percent >= 30) return "#9ecae1"; 
    if (percent >= 25) return "#c6dbef"; 
    return "#eff3ff";                    
}

// EOF