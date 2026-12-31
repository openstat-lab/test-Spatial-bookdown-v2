(() => {
  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text) element.textContent = text;
    return element;
  };

  function initialize() {
    const mergeImages = [...document.querySelectorAll('main img[src*="fig/original-workflow/"], .page-inner img[src*="fig/original-workflow/"]')];
    if (mergeImages.length) {
      const panel = make('section', 'operation-path');
      panel.setAttribute('aria-label', 'POLICE 属性连接');
      const stage = make('div', 'path-frames');
      for (const image of mergeImages) {
        const item = image.closest('li');
        if (!item) continue;
        const title = item.querySelector('strong')?.textContent;
        if (!title) continue;
        const frame = make('section', 'path-frame');
        frame.dataset.step = title;
        frame.append(make('p', 'path-frame-title', title));
        const explanation = [...item.children].find(node => node.tagName === 'P' && !node.querySelector('strong, img'));
        if (explanation) frame.append(explanation.cloneNode(true));
        const screenshot = image.cloneNode();
        screenshot.alt = title;
        frame.append(screenshot);
        stage.append(frame);
      }
      const firstList = mergeImages[0].closest('ol');
      if (stage.children.length && firstList) {
        panel.append(stage);
        firstList.before(panel);
      }
    }

    const paths = [...document.querySelectorAll('.operation-path')];
    for (const path of paths) {
      const stage = path.querySelector('.path-frames');
      const frames = [...(stage?.querySelectorAll('.path-frame') ?? [])];
      if (!frames.length) continue;

      const title = path.getAttribute('aria-label') || '操作演示';
      const window = make('div', 'geoda-window');
      const titleBar = make('div', 'geoda-titlebar', 'GeoDa — ' + title);
      const menu = make('div', 'geoda-toolbar');
      const menuBar = make('div', 'geoda-menubar');
      menuBar.setAttribute('aria-label', 'GeoDa 主菜单');
      const tools = make('div', 'geoda-native-tools');
      const hints = {
        File: [['Open…', /打开 Shapefile|边界数据源|空间图层/], ['Save As…', /保存|导出/]],
        Tools: [['Weights Manager', /权重管理器|创建 GAL|核对权重/]],
        Table: [['Open Table', /查看属性表|属性表/], ['Merge…', /合并|连接/]],
        Map: [['Quantile Map', /CRIME 地图/]],
        Clusters: [['Local Moran’s I', /局部|LISA/]],
        Space: [['Univariate Moran’s I', /打开 Moran 菜单/], ['Bivariate Moran’s I', /双变量命令/],
                ['Empirical Bayes Rate Moran', /EB 率命令/], ['Spatial Correlogram', /打开空间相关图/],
                ['Distance Scatter Plot', /打开距离散点图/]]
      };
      function findStep(pattern) {
        return frames.findIndex(frame => pattern.test(frame.dataset.step));
      }
      for (const name of ['File', 'Edit', 'Tools', 'Table', 'Map', 'Explore', 'Clusters',
                          'Space', 'Time', 'Regression', 'Options', 'Help']) {
        const commands = (hints[name] || []).map(([label, pattern]) => [label, findStep(pattern)]);
        if (name === 'Help') {
          const help = make('a', 'geoda-menu-label', 'Help');
          help.href = 'https://geodacenter.github.io/documentation';
          help.target = '_blank';
          help.rel = 'noopener';
          menuBar.append(help);
        } else if (commands.some(([, position]) => position >= 0)) {
          const dropdown = make('details', 'geoda-menu');
          dropdown.append(make('summary', 'geoda-menu-label', name));
          const items = make('div', 'geoda-menu-items');
          for (const [label, position] of commands) {
            if (position < 0) continue;
            items.append(button(label, () => {
              dropdown.open = false;
              jump(position);
            }));
          }
          dropdown.append(items);
          dropdown.addEventListener('toggle', () => {
            if (dropdown.open) {
              for (const sibling of menuBar.querySelectorAll('details[open]')) {
                if (sibling !== dropdown) sibling.open = false;
              }
            }
          });
          menuBar.append(dropdown);
        } else {
          menuBar.append(make('span', 'geoda-menu-label geoda-unavailable', name));
        }
      }
      for (const [symbol, description, pattern] of [
        ['📁', 'Open', /打开 Shapefile|边界数据源/],
        ['▦', 'Table', /查看属性表|属性表/],
        ['W', 'Weights Manager', /权重管理器|创建 GAL/],
        ['◫', 'Map', /CRIME 地图/],
        ['⤢', 'Moran Scatter Plot', /打开 Moran 菜单|双变量命令|EB 率命令/]
      ]) {
        const position = findStep(pattern);
        const tool = button(symbol, () => jump(position));
        tool.title = description;
        tool.setAttribute('aria-label', description);
        tool.disabled = position < 0;
        tools.append(tool);
      }
      const navigation = make('div', 'geoda-toolbar geoda-status');
      const label = make('label', '', '操作步骤 ');
      const select = make('select');
      const status = make('output');
      status.setAttribute('aria-live', 'polite');
      let index = 0;
      let timer = null;
      function button(text, action) {
        const control = make('button', '', text);
        control.type = 'button';
        control.addEventListener('click', action);
        return control;
      }
      function stop() {
        if (timer !== null) clearInterval(timer);
        timer = null;
        play.textContent = '播放';
      }
      function show(position) {
        index = Math.max(0, Math.min(frames.length - 1, position));
        frames.forEach((frame, number) => { frame.hidden = number !== index; });
        select.selectedIndex = index;
        previous.disabled = index === 0;
        next.disabled = index === frames.length - 1;
        status.textContent = (index + 1) + ' / ' + frames.length;
      }
      function jump(position) {
        stop();
        show(position);
      }
      const previous = button('上一步', () => jump(index - 1));
      const next = button('下一步', () => jump(index + 1));
      const play = button('播放', () => {
        if (timer !== null) return stop();
        if (index === frames.length - 1) show(0);
        play.textContent = '暂停';
        timer = setInterval(() => {
          show(index + 1);
          if (index === frames.length - 1) stop();
        }, 4500);
      });
      frames.forEach((frame, number) => {
        const option = make('option', '', (number + 1) + '. ' + frame.dataset.step);
        select.append(option);
      });
      select.addEventListener('change', () => jump(select.selectedIndex));
      label.append(select);
      menu.append(label);
      navigation.append(previous, play, next, status);
      stage.before(window);
      window.append(titleBar, menuBar, tools, stage, menu, navigation);
      path.classList.add('geoda-replay');
      for (const image of stage.querySelectorAll('img')) {
        image.tabIndex = 0;
        image.setAttribute('role', 'button');
        const open = () => {
          stop();
          const dialog = make('dialog', 'geoda-zoom');
          const close = button('关闭大图', () => dialog.close());
          const full = image.cloneNode();
          full.removeAttribute('role');
          full.removeAttribute('tabindex');
          dialog.append(close, full);
          dialog.addEventListener('close', () => dialog.remove(), {once: true});
          document.body.append(dialog);
          dialog.showModal();
        };
        image.addEventListener('click', open);
        image.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            open();
          }
        });
      }
      show(0);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, {once: true});
  } else {
    initialize();
  }
})();
