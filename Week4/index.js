
// Button
const submitDataButton = document.getElementById("submit-data");
submitDataButton.addEventListener("click", async function(event) {
    event.preventDefault();
    // Gets the value of the user input and add it to the end of the url as a query parameter
    let q = document.getElementById("input-show").value;
    let container = document.querySelector(".show-container");
    container.innerText = "";

    // Fetch the data and add q (user input) to the URL
    let url = "https://api.tvmaze.com/search/shows?q=" + q;
    let showResponse = await fetch(url);
    let data = await showResponse.json();

    // Loops through the data list and create every element dynamically as instructed
    for (let i = 0; i < data.length; i++) {
        let showData = document.createElement("div");
        showData.className = "show-data";

        let img = document.createElement("img");
        img.src = data[i].show.image.medium;



        let showInfo = document.createElement("div");
        showInfo.className ="show-info";


        let title = document.createElement("h1");
        title.innerText = data[i].show.name;

        // Creates the summary- using innerHTML instead of innerText because the field alreayd includes <p> tags
        let summary = document.createElement("p"); 
        summary.innerHTML = data[i].show.summary;

        // lastly append the data to right parents
        showInfo.appendChild(title);
        showInfo.appendChild(summary);

        showData.appendChild(img);
        showData.appendChild(showInfo);
        
        container.appendChild(showData);

    }


})

