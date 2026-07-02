// Comments are a mess, just for myself- own thinking process etc..

const migURL = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/muutl/11a2.px";

// Async function that sends a POST request to finstats (copied basically directly from my Week3 code)
async function getData(url, migrationData) {
    try {
        const response = await fetch(url, {
            method: "POST", // A POST request
            headers: {
                "Content-Type": "application/json" // Specifies that we're looking for JSON
            },
            body: JSON.stringify(migrationData) // Sends the local data as STRING format
        });
        return await response.json(); // Returns the data in JSON-form back to fillTable()
    }
    catch (error) { // In case something goes wrong
        console.error("An error occured", error);
    }
    
};

async function loadGEOJSON() {
    const URL = "https://geo.stat.fi/geoserver/wfs?service=WFS&version=2.0.0&request=GetFeature&typeName=tilastointialueet:kunta4500k&outputFormat=json&srsName=EPSG:4326"

    // Initializing the map as Lappeenranta's coordinates based on a google search
    let map = L.map('map', {minZoom: -3}).setView([61, 28], 2);
    // Fetch and response..
    const response = await fetch(URL);
    const data = await response.json();

    const migrationResponse = await fetch("migration_data_query_2026.json");
    const migData = await migrationResponse.json();

    const resultData = await getData(migURL, migData);

    // Lets create a dictionary with the municipalities and their values, pos, neg
    const migrationDictionary = {};

    // Get the municipalities like in week3
    const municipalities = resultData.dimension.alue_23_20260101.category.label;
    const municipalityNames = Object.values(municipalities);
    const values = resultData.value;

    for (let i = 0; i < municipalityNames.length; i++) {
        const municName = municipalityNames[i];
        
        migrationDictionary[municName] = { // adding to the dictionary where every other index is positive
            positive: values[i*2],     // 0, 2...
            negative: values[i*2 + 1]  // 1, 3...
        };
    }
    
    // Load the actual streetmap and the copyright thingy
    let osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap"
    }).addTo(map);

    // Draws the GeoJSON on the map with line size/weight 2
    let geoJsonLayer = L.geoJSON(data, {
        weight: 2,
        style: (feature) => {
            return getStyleFeature(feature, migrationDictionary);
        },
        onEachFeature: (feature, layer) => {
            getFeature(feature, layer, migrationDictionary)
        }
    });
    
    geoJsonLayer.addTo(map);
    map.fitBounds(geoJsonLayer.getBounds()); // Fits the map and gets the bounds
}

function getFeature(feature, layer, migrationDictionary) {

    if (!feature.properties.name) return;
    const name = feature.properties.nimi // .nimi instead of .name so it matches the muniData
    layer.bindTooltip(name);
    
    // Add the positive and negativde data to muniData and then display it and the name
    const muniData = migrationDictionary[name];
    // When clicking a place display pos/neg data and the munic name
    layer.bindPopup(name + 
        "<br>Positive migration: " + muniData.positive +
        "<br>Negative negative: " + muniData.negative);
}

// Color function for the municipalities
function getStyleFeature(feature, migrationDictionary) {
    // First we get the municip name and then the neg pos data
    const name = feature.properties.nimi;
    const muniData = migrationDictionary[name];
    // hue calculations and return
    let hue = Math.pow((muniData.positive / muniData.negative), 3) *60;
    hue = Math.min(hue, 120);
    return {
        color: "hsl(" + hue + ", 75%, 50%)"
    };
}

loadGEOJSON();

