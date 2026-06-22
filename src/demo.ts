import * as cheerio from 'cheerio';

const html = `你的HTML内容`; // 这里放入你提供的HTML

const $ = cheerio.load(html);

// 方法1：直接通过相邻选择器获取
const country1 = $('span.pl:contains("制片国家/地区:")').next().text().trim();
console.log(country1); // 输出: 日--本

// 方法2：更精确的选择器
const country2 = $('span.pl:contains("制片国家/地区:") + text()').text().trim();
console.log(country2); // 输出: 日--本

// 方法3：遍历所有.pl元素并匹配
$('span.pl').each((index, element) => {
  const text = $(element).text().trim();
  if (text === '制片国家/地区:') {
    const country = $(element).next().text().trim();
    console.log(country); // 输出: 日--本
    return false; // 退出循环
  }
});