import { loadWebFont } from "../../shared/utils/webFont"

// The fonts landing.css is written in. Import this wherever that file is used.
// index.html already asks for them when the visit starts on the landing page.
if (!document.getElementById("ongo-landing-fonts")) loadWebFont("Archivo", "Hind")
