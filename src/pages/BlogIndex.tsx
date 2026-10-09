export type BlogTitle = {
    title: string,
    url: string,
    date: string,
    isProject: boolean,
    tech?: string[],
    tags?: string[],
    imgSrc?: string,
    desc?: string,
    gh?: string,
}

export type Blog = {
    titleElem: BlogTitle
    markdown: string,
}

export const ProjectIndex: Blog[] = [
    {
        titleElem: {
            title: "About this site",
            url: "about-this-site",
            date: "",
            isProject: true,
            tech: ["typescript-original", "react-original"],
            gh: "https://github.com/hodori0719/hodori0719.github.io/tree/gh-pages"
        },
        markdown: require("./About.md"),
    },
]

// Hidden on the live site while posts are being revised (shown on the dev server).
// Keep the check inline: the build then leaves these posts out of the bundle entirely.
export const BlogIndex: Blog[] = process.env.NODE_ENV === 'production' ? [] : [
    {
        titleElem: {
            title: "El Camino Real",
            url: "blog/el-camino-real",
            date: "Mar 15, 2026",
            imgSrc: "../assets/burlingameh.jpg",
            tags: ["Essay"],
            isProject: false,
        },
        markdown: require("./writing/031426.md"),
    },
        {
        titleElem: {
            title: "Gallery",
            url: "blog/gallery",
            date: "",
            imgSrc: "../assets/fighting.jpeg",
            tags: ["Art"],
            isProject: false,
        },
        markdown: require("./Gallery.md"),
    },
]

export const MusicIndex: Blog[] = [
    {
        titleElem: {
            title: "Kiki's Delivery Service",
            desc: "9' — arranged for orchestra by June Yoo; original music by Joe Hisaishi",
            url: "music/work/kikis-delivery-service",
            date: "2025",
            isProject: false,
        },
        markdown: require("./music/kiki.md"),
    },
    {
        titleElem: {
            title: "Merry-Go-Round of Life (from Howl's Moving Castle)",
            desc: "6' — arranged for orchestra by June Yoo; original music by Joe Hisaishi",
            url: "music/work/merry-go-round-of-life",
            date: "2023",
            isProject: false,
        },
        markdown: require("./music/howls.md"),
    },
    {
        titleElem: {
            title: "My Neighbor Totoro and His Dream of Flight",
            desc: "7' — arranged for orchestra by June Yoo; original music by Joe Hisaishi",
            url: "music/work/totoro-wind-rises",
            date: "2024",
            isProject: false,
        },
        markdown: require("./music/totoro.md"),
    },
    {
        titleElem: {
            title: "A Town With an Ocean View (from Kiki's Delivery Service)",
            desc: "2' — arranged for string quartet by June Yoo; original music by Joe Hisaishi",
            url: "music/work/umi-no-mieru-machi",
            date: "2022",
            isProject: false,
        },
        markdown: require("./music/umi.md"),
    },
    {
        titleElem: {
            title: "Let You Break My Heart Again & Lovesick",
            desc: "6' — arranged for orchestra by June Yoo, Andy Wong, and Helen Zhou; original music by Laufey",
            url: "music/work/laufey",
            date: "2025",
            isProject: false,
        },
        markdown: require("./music/laufey.md"),
    },
    {
        titleElem: {
            title: "The TikTok Medley",
            desc: "14' — arranged for orchestra by June Yoo & Kira Tang",
            url: "music/work/tiktok",
            date: "2024",
            isProject: false,
        },
        markdown: require("./music/tiktok.md"),
    },
    {
        titleElem: {
            title: "DPoponomenon",
            desc: "10' — arranged for orchestra by June Yoo; original music by Chappell Roan, Sabrina Carpenter, and Billie Eilish",
            url: "music/work/dpoponomenon",
            date: "2024",
            isProject: false,
        },
        markdown: require("./music/dpoponomenon.md"),
    },
    {
        titleElem: {
            title: "Genshin Impact: from Liyue to Sumeru",
            desc: "12' — arranged for orchestra by June Yoo; original music by Yu-Peng Chen & HOYO-MiX",
            url: "music/work/genshin",
            date: "2022",
            isProject: false,
        },
        markdown: require("./music/genshin.md"),
    },
    {
        titleElem: {
            title: "The Little Mermaid",
            desc: "20' + 1' — arranged for orchestra by June Yoo; original music by Alan Menken",
            url: "music/work/mermaid",
            date: "2023",
            isProject: false,
        },
        markdown: require("./music/mermaid.md"),
    },
    {
        titleElem: {
            title: "Le Festin (from Ratatouille)",
            desc: "3' — arranged for orchestra by June Yoo; original music by Michael Giacchino",
            url: "music/work/le-festin",
            date: "2024",
            isProject: false,
        },
        markdown: require("./music/le-festin.md"),
    },
    {
        titleElem: {
            title: "Bohemian Rhapsody",
            desc: "6' — arranged for mixed ensemble by June Yoo; original music by Queen",
            url: "music/work/bohemian-rhapsody",
            date: "2024",
            isProject: false,
        },
        markdown: require("./music/bohemian-rhapsody.md"),
    },
    {
        titleElem: {
            title: "Minecraft, Suite for Orchestra",
            desc: "11' — arranged for orchestra by June Yoo; original music by C418",
            url: "music/work/minecraft",
            date: "2022",
            isProject: false,
        },
        markdown: require("./music/minecraft.md"),
    },
    {
        titleElem: {
            title: "Umineko no Naku Koro ni",
            desc: "15' — arranged for orchestra by June Yoo; original music by Dai & zts",
            url: "music/work/umineko",
            date: "2025",
            isProject: false,
        },
        markdown: require("./music/umineko.md"),
    },
    {
        titleElem: {
            title: "Songs for Hatsune Miku and Orchestra",
            desc: "25' — arranged for Hatsune Miku and orchestra by June Yoo",
            url: "music/work/miku",
            date: "2026",
            isProject: false,
        },
        markdown: require("./music/miku.md"),
    },
]
