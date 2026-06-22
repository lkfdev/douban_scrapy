import axios, {AxiosResponse} from "axios";
import * as cheerio from "cheerio";
// import { Element } from 'cheerio';
import * as fs from "fs";
import * as path from "path";
import * as xpath from 'xpath';
// import { DOMParser } from '@xmldom/xmldom';
import {DOMParser} from 'xmldom';

import {SelectedValue} from "xpath";

// 电影和电视剧数据类型
interface MediaInfo {
    type: "movie" | "tv";
    title: string;
    classifications: string[];
    country: string;
    release_date: string;
    duration: string;
    introduction: string;
    cover: string;
    score: string;
    status: string;
    status_time: string;
    imdb: string;
    douban_link: string;
}

// 电影和电视剧数据数组
const movies_data: MediaInfo[] = [];

// 请求头信息
const headers = {
    "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7",
    "accept-language": "zh-CN,zh;q=0.9,en;q=0.8,en-GB;q=0.7,en-US;q=0.6",
    "cache-control": "no-cache",
    "pragma": "no-cache",
    "priority": "u=0, i",
    "referer": "https://www.douban.com/people/284151962/?_i=9558119k1EZI0E",
    "sec-ch-ua": '"Chromium";v="130", "Microsoft Edge";v="130", "Not?A_Brand";v="99"',
    "sec-ch-ua-mobile": "?0",
    "sec-ch-ua-platform": '"Windows"',
    "sec-fetch-dest": "document",
    "sec-fetch-mode": "navigate",
    "sec-fetch-site": "same-site",
    "sec-fetch-user": "?1",
    "upgrade-insecure-requests": "1",
    "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0",
    "Cookie": "ll=\"118287\"; bid=k1EZI0ExEGk; push_doumail_num=0; push_noty_num=0; _pk_id.100001.4cf6=03882bedb03ec8fb.1748522273.; _vwo_uuid_v2=DB6203023B53553EE5A48DB9A26037A17|419a43aa21b9031e7ca85ce2591003db; dbcl2=\"284151962:uQ1Q8ktxQNk\"; _ga=GA1.2.1499529781.1746350868; _ga_PRH9EWN86K=GS2.2.s1749395836$o1$g0$t1749395836$j60$l0$h0; __utmz=223695111.1749732916.9.7.utmcsr=douban.com|utmccn=(referral)|utmcmd=referral|utmcct=/people/284151962/; __utmz=30149280.1749741429.1.1.utmcsr=(direct)|utmccn=(direct)|utmcmd=(none); __utmv=30149280.28415; ck=rr3N; _pk_ref.100001.4cf6=%5B%22%22%2C%22%22%2C1750070456%2C%22https%3A%2F%2Fwww.douban.com%2Fpeople%2F284151962%2F%3F_i%3D9732909k1EZI0E%22%5D; _pk_ses.100001.4cf6=1; ap_v=0,6.0; __utma=30149280.1499529781.1746350868.1750005158.1750070456.6; __utmb=30149280.0.10.1750070456; __utmc=30149280; __utma=223695111.1500168903.1748522273.1749745831.1750070456.12; __utmb=223695111.0.10.1750070456; __utmc=223695111",
};

// 功能函数，获取列表的第一个元素
function getFirstText(xpath_str: string): string {
    // return list.length > 0 ? list[0].trim() : "";
    return xpath_str;
}

function getFirstlist(Node: cheerio.Cheerio<Element>): string {

    if (Node.length < 1) {
        return ''
    } else {
        const nextNode = Node[0].nextSibling;
        if (nextNode?.nodeType === 3) { // 3 表示文本节点
            return nextNode.nodeValue?.trim()|| ""

        }
        else {return ''}}


    }

// 获取页面数量
    async function getPages(status: string, mediaType: string): Promise<[number, number]> {
        let baseUrl = "https://movie.douban.com/people/284151962/";
        if (status === "do") {
            baseUrl += "do?start=0&";
        } else if (status === "wish") {
            baseUrl += "wish?start=0&";
        } else if (status === "collect") {
            baseUrl += "collect?start=0&";
        }

        if (mediaType === "tv") {
            baseUrl += "type=tv";
        } else if (mediaType === "movie") {
            baseUrl += "type=movie";
        }

        const response: AxiosResponse<string> = await axios.get(baseUrl, {headers});
        if (response.status !== 200) {
            throw new Error(`Request failed with status code ${response.status}`);
        }

        const $ = cheerio.load(response.data);
        const numsText = $("#db-usr-profile > div:nth-child(2) > h1").text();
        const nums = parseInt(numsText.match(/\d+/g)?.[0] || "0", 10);
        const pages = Math.ceil(nums / 15);

        return [nums, pages];
    }

// 获取电视剧详细信息
    async function getDetailTv(urls: string[], status: string): Promise<void> {
        for (const url of urls) {
            const response: AxiosResponse<string> = await axios.get(url, {headers});
            if (response.status !== 200) {
                throw new Error(`Request failed with status code ${response.status}`);
            }

            const $ = cheerio.load(response.data);

            const doc = new DOMParser().parseFromString(response.data, 'text/html');
            const title = $("#content > h1 > span:nth-child(1)").text();
            const tvClassificationsLis = $("#interest_sectl > div:nth-child(2) > a");
            const tvClassifications = tvClassificationsLis.map((_, el) => $(el).text()).get();
            // const tvCountry = $('span:contains("制片国家")').next().text();
            const tvCountry = getFirstlist($('#info > span:nth-child(11)') as unknown as cheerio.Cheerio<Element>);
            const tvReleaseDate = $('span[property="v:initialReleaseDate"]').text();
            const tvDuration = getFirstlist($('#info > span:nth-child(22)') as unknown as cheerio.Cheerio<Element>);
            const tvIntroduction = getFirstText($('span[property="v:summary"]').text());
            const tvCover = getFirstText($('img[rel="v:image"]').attr("src") || "");
            const tvScore = getFirstText($('strong[property="v:average"]').text());
            const tvStatus = status;
            const tvStatusTime = getFirstText($("#interest_sect_level > div > span > span:nth-child(1)").text());
            const tvImdb = getFirstlist($('#info > span:nth-child(24)')as unknown as cheerio.Cheerio<Element>);
            const tvDoubanLink = url;

            const moviesInfo: MediaInfo = {
                type: "tv",
                title:title,
                classifications: tvClassifications,
                country: tvCountry,
                release_date: tvReleaseDate,
                duration: tvDuration,
                introduction: tvIntroduction,
                cover: tvCover,
                score: tvScore,
                status: tvStatus,
                status_time: tvStatusTime,
                imdb: tvImdb,
                douban_link: tvDoubanLink
            };

            movies_data.push(moviesInfo);
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

// 获取电影详细信息
    async function getDetailMovie(urls: string[], status: string): Promise<void> {
        for (const url of urls) {
            const response: AxiosResponse<string> = await axios.get(url, {headers});
            if (response.status !== 200) {
                throw new Error(`Request failed with status code ${response.status}`);
            }

            const $ = cheerio.load(response.data);
            const title = getFirstText($("#content > h1 > span:nth-child(1)").text());
            const movieClassificationsLis = $("#interest_sectl > div:nth-child(2) > a");
            const movieClassifications = movieClassificationsLis.map((_, el) => getFirstText($(el).text())).get();
            const movieCountry = getFirstlist($('#info > span:nth-child(11)')as unknown as cheerio.Cheerio<Element>);
            const movieReleaseDate = getFirstText($('span[property="v:initialReleaseDate"]').text());
            const movieDuration = getFirstText($('span[property="v:runtime"]').text());
            const movieIntroduction = getFirstText($('span[property="v:summary"]').text());
            const movieCover = getFirstText($('img[rel="v:image"]').attr("src") || "");
            const movieScore = getFirstText($('strong[property="v:average"]').text());
            const movieStatus = status;
            const movieStatusTime = getFirstText($("#interest_sect_level > div > span > span:nth-child(1)").text());
            const movieImdb = getFirstlist($('#info > span:nth-child(23)')as unknown as cheerio.Cheerio<Element>);
            const movieDoubanLink = url;

            const moviesInfo: MediaInfo = {
                type: "movie",
                title:title,
                classifications: movieClassifications,
                country: movieCountry,
                release_date: movieReleaseDate,
                duration: movieDuration,
                introduction: movieIntroduction,
                cover: movieCover,
                score: movieScore,
                status: movieStatus,
                status_time: movieStatusTime,
                imdb: movieImdb,
                douban_link: movieDoubanLink
            };

            movies_data.push(moviesInfo);
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

// 获取链接
    async function getLinks(urls: string[]): Promise<string[]> {
        const links: string[] = [];
        for (const url of urls) {
            const response: AxiosResponse<string> = await axios.get(url, {headers});
            // console.log(response.data)
            if (response.status !== 200) {
                throw new Error(`Request failed with status code ${response.status}`);
            }

            const $ = cheerio.load(response.data);
            const lis = $("#content > div.grid-16-8.clearfix > div.article > div.grid-view >div");
            lis.each((_, el) => {
                const src = getFirstText($(el).find("div:nth-child(1) > a").attr("href") || "");
                if (src) {
                    links.push(src);
                }
            });
        }

        return links;
    }

// 获取在看的电影和电视剧
    async function getDo(): Promise<void> {
        const [numsMovie, pagesMovie] = await getPages("do", "movie");
        const [numsTv, pagesTv] = await getPages("do", "tv");
        const urlMovies = Array.from({length: pagesMovie}, (_, i) => `https://movie.douban.com/people/284151962/do?start=${i * 15}&type=movie`);
        const urlTvs = Array.from({length: pagesTv}, (_, i) => `https://movie.douban.com/people/284151962/do?start=${i * 15}&type=tv`);
        const status = "在看";
        const movieLinks = await getLinks(urlMovies);
        const tvLinks = await getLinks(urlTvs);
        await getDetailMovie(movieLinks, status);
        await getDetailTv(tvLinks, status);
    }

// 获取想看的电影和电视剧
    async function getWish(): Promise<void> {
        const [numsMovie, pagesMovie] = await getPages("wish", "movie");
        const [numsTv, pagesTv] = await getPages("wish", "tv");
        const urlMovies = Array.from({length: pagesMovie}, (_, i) => `https://movie.douban.com/people/284151962/wish?start=${i * 15}&type=movie`);
        const urlTvs = Array.from({length: pagesTv}, (_, i) => `https://movie.douban.com/people/284151962/wish?start=${i * 15}&type=tv`);
        const status = "想看";
        const moviesLinks = await getLinks(urlMovies);
        const tvLinks = await getLinks(urlTvs);
        await getDetailMovie(moviesLinks, status);
        await getDetailTv(tvLinks, status);
    }

// 获取已看的电影和电视剧
    async function getCollect(): Promise<void> {
        const [numsMovie, pagesMovie] = await getPages("collect", "movie");
        const [numsTv, pagesTv] = await getPages("collect", "tv");
        const urlMovies = Array.from({length: pagesMovie}, (_, i) => `https://movie.douban.com/people/284151962/collect?start=${i * 15}&type=movie`);
        const urlTvs = Array.from({length: pagesTv}, (_, i) => `https://movie.douban.com/people/284151962/collect?start=${i * 15}&type=tv`);
        const status = "已看";
        const moviesLinks = await getLinks(urlMovies);
        const tvLinks = await getLinks(urlTvs);
        await getDetailMovie(moviesLinks, status);
        await getDetailTv(tvLinks, status);
    }

// 保存数据到 JSON 文件
    function saveData(data: MediaInfo[]): void {
        const filePath = path.join(__dirname, "movies.json");
        fs.writeFile(filePath, JSON.stringify(data, null, 4), "utf-8", (err) => {
            if (err) {
                console.error("Error saving JSON file:", err);
            } else {
                console.log("JSON 文件已经生成！");
            }
        });
    }

// 主函数
    async function main(): Promise<void> {
        try {
            // await getDo();
            // await getWish();
            await getCollect();
            saveData(movies_data);
        } catch (error) {
            console.error("An error occurred:", error);
        }
    }

// 执行主函数
    main();