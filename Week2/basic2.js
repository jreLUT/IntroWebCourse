console.log("working");

document.getElementById("submit-data").addEventListener("click", function(event) {
    event.preventDefault();
    let table = document.querySelector("#my-table tbody");
    let username = document.getElementById("input-username");
    let email = document.getElementById("input-email");
    let admin = document.getElementById("input-admin");
    const file = document.getElementById("input-image").files[0];
    
    // Creates the URL only if a file is actually chsoen
    let image = null;
    if (file) {
        image = URL.createObjectURL(file);
    }


    let rows = table.querySelectorAll("tr");
    let data_replaced = false;
    let columns = null;

    for (let i = 0; i < rows.length; i++) { // Loop through all the rows
        columns = rows[i].cells;

        // If a username corresponds to the given username (cell 0), then we update the data
        if (columns[0].innerText === username.value) {
            columns[1].innerText = email.value;
            if (admin.checked) {
                columns[2].innerText = "X";
            }
            else {
                columns[2].innerText = "-";
            }

            if (image) {
                columns[3].innerHTML = ""; // Gets rid of the previous image
                let img = document.createElement("img");
                img.src = image;
                img.width = 64;
                img.height = 64;
                columns[3].appendChild(img);
            }
            data_replaced = true;
            break;
        }
    }

    if (data_replaced === false) {
        // We create a new row at the end of the table- with the 3 columns
        const newRow = table.insertRow(-1); // New row at the end of the table
        const column1 = newRow.insertCell(0);
        const column2 = newRow.insertCell(1);
        const column3 = newRow.insertCell(2);
        const column4 = newRow.insertCell(3);

        column1.innerText = username.value;
        column2.innerText = email.value;

        if (admin.checked) {
            column3.innerText = "X";
        }
        else {
            column3.innerText = "-";
        }
        if (image) {
            let img = document.createElement("img"); // Creates the image and then we set the sizes
            img.src = image; // Sets the path
            img.height = 64; // Height and weight in pixels
            img.width = 64; 
            column4.appendChild(img);
        }
        else {
            column4.innerText = "No photo";
        }
        
    }
    // Resets the values
    username.value = "";
    email.value = "";
    admin.checked = false;
    document.getElementById("input-image").value = "";
});

document.getElementById("empty-table").addEventListener("click", function() {
    document.querySelector("#my-table tbody").innerHTML = "";
});