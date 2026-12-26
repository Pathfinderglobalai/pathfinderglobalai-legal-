const careerSearch = document.getElementById("career-search");
const queryInput = document.getElementById("career-query");
const statusText = document.getElementById("career-search-status");
const resultsList = document.getElementById("career-search-results");
const sourceCredit = document.getElementById("career-search-credit");
const searchButton = careerSearch.querySelector("button");
const searchEndpoint = "https://wjoxqoupymeptjuxhirq.supabase.co/functions/v1/career-search";
const searchKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Indqb3hxb3VweW1lcHRqdXhoaXJxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0ODQ5MDMsImV4cCI6MjExMjA2MDkwM30.umHqFzGp4s-hllkED--bWbSbmx6Y9lbASe_QJNsIKGk";

document.querySelectorAll("[data-career-title]").forEach((button) => {
  button.addEventListener("click", () => {
    queryInput.value = button.dataset.careerTitle;
    careerSearch.requestSubmit();
  });
});

careerSearch.addEventListener("submit", async (event) => {
  event.preventDefault();
  const query = queryInput.value.trim();
  resultsList.replaceChildren();
  resultsList.hidden = true;
  sourceCredit.hidden = true;
  statusText.hidden = false;
  if (query.length < 2) {
    statusText.textContent = "Enter at least two characters.";
    return;
  }

  searchButton.disabled = true;
  queryInput.readOnly = true;
  statusText.textContent = "Searching careers…";
  try {
    const response = await fetch(searchEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + searchKey,
        apikey: searchKey,
      },
      body: JSON.stringify({ query }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error("Career search failed");
    const { results } = await response.json();
    for (const result of results) {
      const item = document.createElement("li");
      const title = document.createElement("strong");
      title.textContent = result.title;
      item.append(title, document.createTextNode(" · " + result.description));
      resultsList.append(item);
    }
    resultsList.hidden = results.length === 0;
    sourceCredit.hidden = resultsList.hidden;
    statusText.textContent = results.length ? "Matching careers" : "No directory match. You can still test the title you entered below.";
  } catch {
    statusText.textContent = "Career search is temporarily unavailable. Please try again.";
  } finally {
    searchButton.disabled = false;
    queryInput.readOnly = false;
  }
});
