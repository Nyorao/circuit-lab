# 电学实验室

初中、高中电学实验的交互网站。包含 37 个接线实验（59 种接法，每种都配有电路图）和 20 个情景实验，另有自由实验台、仪器图鉴和读数练习。

## 使用

下载 `电学实验室.html` 这一个文件，双击就能打开，不需要联网，也不需要安装任何东西。下载整个仓库的话，双击 `index.html` 效果相同。

## 代码结构

- `js/engine.js` 电路求解（节点电压法、瞬态、二极管迭代、变压器互感）和接线检查
- `js/parts.js` 元件库：外观、电路符号、物理模型
- `js/bench.js` 实验台与情景画布
- `js/exp-junior.js`、`js/exp-senior.js` 接线类实验
- `js/scenes.js` 情景类实验（静电、磁场、电磁感应等）
- `js/diagram.js` 每个接线实验的标准电路图，以及与实物接线的比对
- `js/app.js` 页面

## 开发

加一个新实验：在 `exp-*.js` 里照现有格式追加一项，写明 `parts`（类型、编号、坐标、参数）和 `wires`（接线柱对），再到 `js/diagram.js` 的 `DIAG` 里画出对应的电路图。

`node build.js` 会把整个网站打包成一个文件 `电学实验室.html`，方便拷贝或发送。

测试：`node test/engine.test.js`、`node test/dynamic.test.js`、`node test/wiring.test.js`、`node test/diagram.test.js`（核对电路图与实物接线是否一致）。
