export const DILLER =[
    {id: "javascript", ad:"JavaScript", dosya: "main.js"},
    {id: "python", ad:"Python", dosya: "main.py"},
    {id: "csharp", ad:"C#", dosya: "main.cs"},
    {id: "html", ad:"HTML", dosya: "index.html"},
    {id: "css", ad:"CSS", dosya: "style.css"}
]

export const BASLANGIC_KODU = `
    //CodeShareLab'e Hoş Geldin!
    function merhaba(isim){
        return "Merhaba" + isim
    }
    console.log(merhaba("Dünya"));
    `

export function dilBul(id) {
    return DILLER.find((d) => d.id === id) ?? DILLER[0];
}

	