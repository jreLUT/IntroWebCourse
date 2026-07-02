const url = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/vaerak/11ra.px"
const employmentURL = "https://pxdata.stat.fi/PxWeb/api/v1/fi/StatFin/tyokay/115b.px"
const table = document.getElementById("data-body");

// Async function that sends a POST request to finstats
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
// Fetches data from a local json and an API and then appends the data to a table
async function fillTable() {
    // fetches the local JSON
    const popResponse = await fetch("population_query.json");

    const populationData = await popResponse.json();
    // Sends the POST request...
    const resultData = await getData(url, populationData);

    // Cities and populations
    const municipalities = resultData.dimension.alue_23_20260101.category.label;
    const population = resultData.value;
    // Same procedure for the employment data
    const empResponse = await fetch("employment_query.json");
    const employmentData = await empResponse.json();

    const employmentResult = await getData(employmentURL, employmentData);
    const employmentAmounts = employmentResult.value; 

    const municipalityNames = Object.values(municipalities); // Turns the values into a array we can loop through

    for (let i = 0; i < municipalityNames.length; i++) { // Loops t hrough the data using keys, creates the rows and columns and finally inserts the data

        let employmentPercentage = (Number(employmentAmounts[i]) / Number(population[i])) * 100;
        // Create row and columns
        let tr = document.createElement("tr");
        let td1 = document.createElement("td");
        let td2 = document.createElement("td");
        let td3 = document.createElement("td");
        let td4 = document.createElement("td");
        // Add data to cells
        td1.innerText = municipalityNames[i];
        td2.innerText = population[i];
        td3.innerText = employmentAmounts[i];
        td4.innerText = employmentPercentage.toFixed(2) + "%";

        // Colors for the percentages... if over 45%, add the tr to a class with the specified color etc.
        if (employmentPercentage > 45) {
            tr.classList.add("over-45")
        } 
        else if (employmentPercentage < 22) {
            tr.classList.add("under-22")
        }

        // Add cells
        tr.appendChild(td1);
        tr.appendChild(td2);
        tr.appendChild(td3);
        tr.appendChild(td4);
        // Finally add the row to the table
        table.appendChild(tr);
    }
}
// Call the fillTable() as soon as page is loaded
document.addEventListener("DOMContentLoaded", fillTable);
