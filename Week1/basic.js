
document.getElementById("my-button").addEventListener("click", function() {
    console.log("Hello world"); // PRint to console
    let header1 = document.getElementById("h1"); // Assign the header to a variable
    header1.innerText = "Moi maailma!"; // Assign a string to the variable
});

document.getElementById("add-data").addEventListener("click", function() {
    console.log("Added data to the list");
    let list = document.getElementById("my-list"); // Assign the list to a variable
    let added_element = document.createElement("li"); // Create the element
    let textarea = document.getElementById("my-text");
    added_element.innerText = textarea.value; // Assigns the value in the text area to the element
    list.append(added_element); // Add the element
    textarea.value = ""; // Resets the textarea

});
