// api.js file, contains the functions for fetching the data from the API and creating the search list for the municipalities

// Function to send a POST request to the API and get the actualy data
async function getData(url, populationData) {
    try {
        const response = await fetch(url, {
            method: "POST", // A POST request
            headers: {
                "Content-Type": "application/json" // Specifies that we're looking for JSON
            },
            body: JSON.stringify(populationData) // Sends the local data as STRING format
        });
        if (!response.ok) {
            console.log(await response.text());
            throw new Error(response.status);
        }
        return await response.json(); // Returns the data in JSON-form back to fillTable()
    }
    catch (error) { // In case something goes wrong
        console.error("An error occured", error);
    }
    
};

// Function to fetch population data
async function fetchPopulationData() {
    const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11ra.px";

    // fetches the local JSON
    const populationResponse = await fetch("data/population_query.json");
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


// Function to fetch employment data
async function fetchEmploymentData() {
    const employmentURL = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/tyokay/115b.px";

    const empResponse = await fetch("data/employment_query.json");
    const employmentData = await empResponse.json();

    const employmentResult = await getData(employmentURL, employmentData);
    const employmentAmounts = employmentResult.value; 
    console.log(employmentResult);

    const municipalities = employmentResult.dimension.alue_23_20250101.category.label;
    const municipalityNames = Object.values(municipalities);

    // We build a dictionary for the employment data as well, so we can access it by municipality name
    const employmentDictionary = {};
    for (let i = 0; i < municipalityNames.length; i++) {
        employmentDictionary[municipalityNames[i]] = employmentAmounts[i];
    }
    
    return employmentDictionary;

}

// EOF