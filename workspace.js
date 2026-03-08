async function buildTable() {

    const table = document.getElementById("tableBody");
    table.innerHTML = "";

    let savedRows = {};

    try {

        const res = await fetch(`http://localhost:3000/export/${encodeURIComponent(currentTimestamp)}`);
        const data = await res.json();

        data.forEach(r => {
            savedRows[r.cue_number] = r;
        });

    } catch (err) {
        console.error("Failed to fetch saved rows", err);
    }

    for (let i = 1; i <= TOTAL; i++) {

        const row = document.createElement("tr");

        if (savedRows[i]) {

            const saved = savedRows[i];

            row.innerHTML = `
                <td>${i}</td>
                <td class="gray email-preview" onclick="showFullEmail(this)" data-full="${encodeURIComponent(saved.email)}">
                    ${previewText(saved.email)}
                </td>
                <td class="gray">${saved.category}</td>
                <td>
                    <button onclick="resetCategory(${i})" style="background:#FF5733;color:white;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;">Reset</button>
                </td>
            `;

        } else {

            let select = `<select onchange="saveRow(${i},this)">`;

            categories.forEach((c, index) => {
                select += `<option value="${c}" ${index === 0 ? "disabled selected" : ""}>${c}</option>`;
            });

            select += "</select>";

            row.innerHTML = `
                <td>${i}</td>
                <td contenteditable="true" id="email_${i}"></td>
                <td id="cat_${i}">${select}</td>
                <td>
                    <button onclick="resetCategory(${i})" style="background:#FF5733;color:white;border:none;padding:5px 10px;border-radius:4px;cursor:pointer;">Reset</button>
                </td>
            `;

        }

        table.appendChild(row);
    }
}



function saveRow(i, select) {

    const emailCell = document.getElementById("email_" + i);
    const email = emailCell.innerText.trim();

    if (!email) {

        alert("Enter email first");
        select.selectedIndex = 0;
        return;

    }

    const category = select.value;

    fetch('http://localhost:3000/save-row', {

            method: 'POST',
            headers: { 'Content-Type': 'application/json' },

            body: JSON.stringify({
                annotator_name: currentName,
                timestamp_str: currentTimestamp,
                cue_number: i,
                email: email,
                category: category
            })

        })
        .then(res => res.json())
        .then(data => {

            if (data.success) {

                const row = select.parentElement.parentElement;

                emailCell.contentEditable = false;

                row.children[2].innerText = category;

                emailCell.innerHTML = previewText(email);
                emailCell.setAttribute("data-full", encodeURIComponent(email));
                emailCell.classList.add("email-preview");

                emailCell.onclick = function() {
                    showFullEmail(this);
                };

            }

        })
        .catch(err => console.error(err));

}



function resetCategory(i) {

    const row = document.getElementById("tableBody").children[i - 1];

    let select = `<select onchange="saveRow(${i},this)">`;

    categories.forEach((c, index) => {
        select += `<option value="${c}" ${index===0 ? "disabled selected" : ""}>${c}</option>`;
    });

    select += "</select>";

    row.children[2].innerHTML = select;

}



function exportData() {
    const table = document.getElementById("tableBody");
    if (!table) return;

    let csv = "Email,Category\n";

    for (let row of table.rows) {

        const emailCell = row.querySelector(".email");
        const categoryCell = row.cells[2]; // category cell

        // Get full email
        let email = emailCell.getAttribute("data-full") ?
            decodeURIComponent(emailCell.getAttribute("data-full")) :
            emailCell.innerText.trim();

        // Get category
        let category = "";
        if (categoryCell.querySelector("select")) {
            // If select exists (not saved yet)
            category = categoryCell.querySelector("select").value;
        } else {
            // Already saved, just take text
            category = categoryCell.innerText.trim();
        }

        // Wrap in quotes to handle commas/line breaks
        function csvSafe(text) {
            if (!text) return "";
            text = text.toString().replace(/"/g, '""');
            return `"${text}"`;
        }

        csv += csvSafe(email) + "," + csvSafe(category) + "\n";
    }

    // Export CSV
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `email_categories_${currentTimestamp}.csv`;
    a.click();

    alert("Data exported successfully!");
}


/* ================= EMAIL PREVIEW ================= */

function previewText(text) {

    const words = text.split(" ");

    if (words.length <= 5) return text;

    return words.slice(0, 5).join(" ") + " ...";

}



/* ================= FULL EMAIL POPUP ================= */

function showFullEmail(cell) {

    const full = decodeURIComponent(cell.getAttribute("data-full"));

    const modal = document.createElement("div");

    modal.style.position = "fixed";
    modal.style.top = "0";
    modal.style.left = "0";
    modal.style.width = "100%";
    modal.style.height = "100%";
    modal.style.background = "rgba(0,0,0,0.6)";
    modal.style.display = "flex";
    modal.style.alignItems = "center";
    modal.style.justifyContent = "center";

    modal.innerHTML = `
        <div style="background:white;padding:20px;width:600px;max-height:80%;overflow:auto;border-radius:6px;">
            <h3>Full Email</h3>
            <p style="white-space:pre-wrap">${full}</p>
            <button onclick="this.closest('div').parentElement.remove()">Close</button>
        </div>
    `;

    document.body.appendChild(modal);
}