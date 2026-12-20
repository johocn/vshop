<template>
  <view class="page">
    <view v-if="loading" class="hint">{{ $t('campusMerchant.loading') }}</view>
    <template v-else>
      <view class="topbar">
        <view class="stat" @tap="goCompleted">
          <text class="stat-num">{{ board.completedToday }}</text>
          <text class="stat-lbl">{{ $t('campusMerchant.completedToday') }}</text>
        </view>
        <view class="stat" @tap="goCompleted">
          <text class="stat-num">¥{{ fenToYuan(board.completedTodayAmount) }}</text>
          <text class="stat-lbl">{{ $t('campusMerchant.completedAmount') }}</text>
        </view>
        <view class="switch" :class="{ on: board.openNow }" @tap="toggleOpen">
          <text class="switch-lbl">{{ board.paused ? $t('campusMerchant.closed') : (board.openNow ? $t('campusMerchant.open') : $t('campusMerchant.closedByHours')) }}</text>
        </view>
      </view>
      <!-- 今日待办（§83）：售后 / 催单 / 退款失败 / 超时 / 日报未推送（§118），数字为 0 的项不显示，全 0 时整条不占位 -->
      <view v-if="todoChips.length" class="todobar">
        <text class="t-lbl">{{ $t('campusMerchant.todoTitle') }}</text>
        <view class="t-chips">
          <text
            v-for="c in todoChips" :key="c.key" class="t-chip"
            :class="{ warn: c.warn }" @tap="goTodo(c.key)"
          >{{ c.label }}{{ c.n === null ? '' : ' ' + c.n }}</text>
        </view>
      </view>
      <!-- 休业日未出餐提醒（§71）：休业当天仍有待接单/备餐中订单，点击直达对应栏 -->
      <view v-if="board.closedToday && board.unfinishedOrders > 0" class="closedbar" @tap="goUnfinished">
        <text class="c-lbl">{{ closedUnfinishedText }}</text>
        <text class="c-chev">›</text>
      </view>
      <!-- 顾客催单提醒（§78）：顾客点了「催一催」但商家还没确认，点一下直达有催单的栏 -->
      <view v-if="board.urgedCount > 0" class="urgebar" @tap="goUrged">
        <text class="u-lbl">{{ $t('campusMerchant.urgeBar').replace('{n}', String(board.urgedCount)) }}</text>
        <text class="c-chev">›</text>
      </view>
      <!-- 营业时间自动开关门：下次开门/打烊倒计时；打烊前 15 分钟标橙 -->
      <view v-if="clockText" class="clockbar" :class="{ warn: closingSoon }">
        <text>{{ clockText }}</text>
      </view>
      <view class="entrybar" @tap="goSettings">
        <text class="e-lbl">{{ $t('nav.campusStoreSettings') }}</text>
        <text class="e-chev">›</text>
      </view>
      <!-- KDS 出餐屏（P1-4）：后厨大屏，与工作台共用同一订单状态机 -->
      <view class="entrybar" @tap="goKitchen">
        <text class="e-lbl">{{ $t('campusMerchant.kitchenEntry') }}</text>
        <text class="e-chev">›</text>
      </view>

      <!-- 备餐汇总（§79）：今日各商品待做/已做份数，按份备料并一键复制清单 -->
      <view class="entrybar" @tap="openPrep">
        <text class="e-lbl">{{ $t('campusMerchant.prepEntry') }}</text>
        <text class="e-chev">›</text>
      </view>
      <!-- 营业日报（§80）：单日 KPI + 时段分布 + 商品 Top5 + 对比昨日/近 7 日均值 -->
      <view class="entrybar" @tap="goDailyReport">
        <text class="e-lbl">{{ $t('campusMerchant.dailyReportEntry') }}</text>
        <text class="e-chev">›</text>
      </view>
      <!-- 售后申请（§81）：顾客 C 端提交的退款申请，商家同意即退款到账 / 驳回填理由 -->
      <view class="entrybar" @tap="goAfterSales">
        <text class="e-lbl">{{ $t('campusMerchant.afterSalesEntry') }}</text>
        <text v-if="board.afterSalesPending > 0" class="e-badge">{{ board.afterSalesPending }}</text>
        <text class="e-chev">›</text>
      </view>
      <!-- 退款记录台账（§77）：区间退款明细 + 汇总，与对账页退款同口径 -->
      <view class="entrybar" @tap="goRefundRecords">
        <text class="e-lbl">{{ $t('campusMerchant.refundRecordsEntry') }}</text>
        <text v-if="board.refundFailed > 0" class="e-badge">{{ board.refundFailed }}</text>
        <text class="e-chev">›</text>
      </view>
      <view class="voicebar">
        <text class="v-lbl">{{ $t('campusMerchant.voiceTitle') }}</text>
        <text class="v-test" @tap="testVoice">{{ $t('campusMerchant.voiceTest') }}</text>
        <view class="v-switch" :class="{ on: voiceEnabled }" @tap="toggleVoice">
          <text class="v-switch-lbl">{{ voiceEnabled ? $t('campusMerchant.voiceOn') : $t('campusMerchant.voiceOff') }}</text>
        </view>
      </view>
      <!-- 播报可用性：只说「能不能出声」，不把检测到发音人当作语音可用 -->
      <view class="voice-status" :class="voiceStatusLevel">
        <text>{{ voiceStatusText }}</text>
      </view>
      <view v-if="voiceHint" class="voice-hint" @tap="testVoice">
        <text>{{ voiceHint }}</text>
      </view>
      <!-- 逐条试听：灰掉的表示该录音文件当前不可用（缺失或网络失败） -->
      <view class="voice-audition">
        <text class="va-title">{{ $t('campusMerchant.voiceAuditionTitle') }}</text>
        <view class="va-chips">
          <view
            v-for="k in voiceKeys"
            :key="k"
            class="va-chip"
            :class="{ off: !audioReadyMap[k] }"
            @tap="auditionVoice(k)"
          >
            <text>{{ voiceLabel(k) }}</text>
          </view>
        </view>
      </view>
      <view v-if="!audioUnlocked" class="voice-unlock" @tap="unlockAudio">
        <text>{{ $t('campusMerchant.voiceUnlock') }}</text>
      </view>
      <!-- 播报记录：最近 20 条，可复制成文本，用于定位「时好时坏」 -->
      <view class="voice-log">
        <view class="vl-head">
          <text class="vl-title">{{ $t('campusMerchant.voiceLogTitle') }}</text>
          <text class="vl-copy" @tap="copyVoiceLog">{{ $t('campusMerchant.voiceLogCopy') }}</text>
        </view>
        <view v-if="voiceLog.length === 0" class="vl-empty">
          <text>{{ $t('campusMerchant.voiceLogEmpty') }}</text>
        </view>
        <scroll-view v-else scroll-y class="vl-list">
          <view v-for="(r, i) in voiceLog" :key="i" class="vl-row" :class="'r-' + r.result">
            <text class="vl-time">{{ fmtClock(r.at) }}</text>
            <text class="vl-key">{{ voiceLabel(r.key) }}</text>
            <text class="vl-res">{{ voiceResultLabel(r.result) }}</text>
            <text class="vl-gesture">{{ r.gesture ? $t('campusMerchant.voiceLogGesture') : $t('campusMerchant.voiceLogAuto') }}</text>
          </view>
        </scroll-view>
      </view>
      <view v-if="!board.merchantConfirmEnabled" class="notice">{{ $t('campusMerchant.notConfirmMode') }}</view>
      <view v-if="board.printMode !== 'off'" class="printbar" :class="{ bad: printBad }">
        <view class="p-status">
          <text class="p-dot" :class="{ bad: printBad, wait: isLocal && lodopReady === 'probing' }"></text>
          <text class="p-mode">{{ printStatusText }}</text>
          <text v-if="failedCount" class="p-warn">{{ $t('campusMerchant.printFailedCount').replace('{n}', String(failedCount)) }}</text>
        </view>
        <view class="p-ops">
          <button v-if="isLocal && lodopReady === 'fail'" class="p-btn" @tap="probePrinter(true)">
            {{ $t('campusMerchant.printRetryConnect') }}
          </button>
          <!-- 云打印通道：一键连通性测试（验证账号/设备/密钥） -->
          <button v-if="!isLocal" class="p-btn" :disabled="cloudTesting" @tap="testCloudPrint">
            {{ cloudTesting ? $t('campusMerchant.printing') : $t('campusMerchant.printTestCloud') }}
          </button>
          <button v-if="failedCount" class="p-btn" :disabled="isLocal && lodopReady !== 'ok'" @tap="retryFailed">
            {{ $t('campusMerchant.printRetryFailed') }}
          </button>
          <!-- 云打印任务排障（§87）：最近留痕 + 失败原因 + 单条重打 -->
          <button v-if="!isLocal" class="p-btn ghost" @tap="openPrintJobs">
            {{ $t('campusMerchant.printJobsEntry') }}
          </button>
          <button class="p-btn ghost" @tap="showPrintHelp">{{ $t('campusMerchant.printHelp') }}</button>
        </view>
      </view>

      <!-- 已送达可退款（§77）：今日完成的订单直接在工作台发起退款，与对账页共用面板与 mutation -->
      <view v-if="refundableDone.length" class="refund-box">
        <view class="rb-head" @tap="goCompleted">
          <text class="rb-title">{{ $t('campusMerchant.recentDoneTitle') }}</text>
          <text class="rb-more">{{ $t('campusMerchant.recentDoneMore') }} ›</text>
        </view>
        <view v-for="o in refundableDone" :key="o.id" class="rb-row">
          <view class="rb-main">
            <text class="rb-code">{{ o.code }}</text>
            <text class="rb-place">{{ o.zone }} {{ o.building }}</text>
          </view>
          <button class="rb-btn" @tap="openRefund(o)">
            {{ $t('campusMerchant.recentDoneRefund') }} · ¥{{ fenToYuanFixed(o.refundable) }}
          </button>
        </view>
      </view>

      <view class="tabs">
        <view
          v-for="t in TABS" :key="t.key"
          class="tab" :class="{ on: tab === t.key }" @tap="switchTab(t.key)"
        >
          <text>{{ $t(t.label) }}</text>
          <text v-if="tab === t.key && isPickable(t.key) && picked.length" class="pick-badge">{{ picked.length }}</text>
          <text v-else-if="listOf(t.key).length" class="badge">{{ listOf(t.key).length }}</text>
        </view>
      </view>

      <!-- 订单检索/筛选（§74）：单号（可后 4 位）/楼栋/手机尾号/备注 + 区域 chips + 按楼栋分组拣单 -->
      <view class="searchbar">
        <input v-model="kw" class="s-input" :placeholder="$t('campusMerchant.searchPlaceholder')" />
        <text v-if="kw" class="s-clear" @tap="clearFilters">✕</text>
      </view>
      <view class="filters">
        <view class="f-chip" :class="{ on: !activeZone }" @tap="setZone('')">
          <text>{{ $t('campusMerchant.searchZoneAll') }}</text>
        </view>
        <view v-for="z in zones" :key="z" class="f-chip" :class="{ on: activeZone === z }" @tap="setZone(z)">
          <text>{{ z }}</text>
        </view>
        <view class="f-group" :class="{ on: groupByBuilding }" @tap="toggleGroup">
          <text class="g-box" :class="{ on: groupByBuilding }">{{ groupByBuilding ? '✓' : '' }}</text>
          <text class="g-lbl">{{ $t('campusMerchant.groupByBuilding') }}</text>
        </view>
      </view>
      <view v-if="filterActive" class="countbar">
        <text class="c-txt">{{ searchCountText }}</text>
        <text class="c-clear" @tap="clearFilters">{{ $t('campusMerchant.searchClear') }}</text>
      </view>

      <!-- 批量操作条（§73）：待接单/备餐中可多选，一次接单或出餐，失败单跳过并回报 -->
      <view v-if="pickableTab && shownList.length" class="batchbar">
        <view class="b-all" @tap="togglePickAll">
          <text class="b-box" :class="{ on: allPicked }">{{ allPicked ? '✓' : '' }}</text>
          <text class="b-lbl">{{ $t('campusMerchant.batchSelectAll') }}</text>
        </view>
        <text class="b-count">{{ $t('campusMerchant.batchPicked').replace('{n}', String(picked.length)) }}</text>
        <button class="b-act" :disabled="batchBusy || !picked.length" @tap="runBatch(tab === 'pending' ? 'accept' : 'cook')">
          {{ batchBusy ? $t('campusMerchant.batchBusy') : (tab === 'pending' ? $t('campusMerchant.batchAccept') : $t('campusMerchant.batchCookingDone')) }}
        </button>
      </view>

      <!-- 检索无结果专属空态（§74）：与「本栏暂无订单」区分，避免商家误以为没单 -->
      <view v-if="filterActive && !shownList.length" class="hint empty">
        <text>{{ $t('campusMerchant.searchEmpty') }}</text>
        <button class="empty-act" @tap="clearFilters">{{ $t('campusMerchant.searchClear') }}</button>
      </view>
      <view v-else-if="!listOf(tab).length" class="hint">{{ $t('campusMerchant.emptyTab') }}</view>
      <view v-for="g in groups" :key="g.key">
        <!-- 分组组头（§74）：楼栋 + 单数 + 最早等待分钟，便于按楼栋集中拣单 -->
        <view v-if="groupByBuilding && g.label" class="group-head">
          <text class="gh-name">{{ g.label }}</text>
          <text class="gh-num">{{ $t('campusMerchant.groupOrders').replace('{n}', String(g.orders.length)) }}</text>
          <text v-if="g.waitMin != null" class="gh-wait">{{ $t('campusMerchant.groupEarliest').replace('{n}', String(g.waitMin)) }}</text>
        </view>
        <view v-for="o in g.orders" :key="o.id" class="card" :class="{ selected: isPicked(o) }">
          <view class="row head">
            <view v-if="pickableTab" class="pick" :class="{ on: isPicked(o) }" @tap.stop="togglePick(o)">
              <text v-if="isPicked(o)">✓</text>
            </view>
            <text class="code">{{ o.code }}</text>
            <text v-if="isUnprinted(o)" class="unprinted">{{ $t('campusMerchant.printUnprinted') }}</text>
            <text class="time">{{ hhmm(o.createdAt) }}</text>
            <text v-if="o.route" class="route">{{ o.route }}</text>
          </view>
          <!-- 顾客催单（§78）：商家确认「已知晓」后解除；顾客再次催单会重新出现 -->
          <view v-if="o.urged" class="urge-row">
            <text class="urge-tag">{{ $t('campusMerchant.urgeTag') }}</text>
            <text v-if="o.urgedAt" class="urge-time">{{ $t('campusMerchant.urgeAt').replace('{t}', hhmm(o.urgedAt)) }}</text>
            <button class="urge-ack" :disabled="actingId === o.id" @tap="ackUrge(o)">{{ $t('campusMerchant.urgeAck') }}</button>
          </view>
          <view v-if="o.provider || o.thirdPartyNo" class="row ext">
            <text class="ext-txt">{{ providerLabel(o.provider) }}</text>
            <text v-if="o.thirdPartyNo" class="ext-no">{{ o.thirdPartyNo }}</text>
          </view>
          <!-- 交接码：第一段送达交接点后生成，交给取货骑手核对（防丢餐扯皮） -->
          <view v-if="o.handoverCode" class="row code-row">
            <text class="code-label">{{ $t('campusMerchant.handoverCode') }}</text>
            <text class="code-val">{{ o.handoverCode }}</text>
          </view>
          <view class="row dest">
            <text class="dest-txt">{{ o.zone }} {{ o.building }}<text v-if="o.deliveryDetail"> · {{ o.deliveryDetail }}</text></text>
            <text v-if="o.slotText" class="slot">{{ o.slotText }}</text>
          </view>
          <!-- 顾客手机（§74）：仅脱敏号，点击复制便于与顾客对单；明文不出服务端 -->
          <view v-if="o.customerPhone" class="row phone" @tap="copyPhone(o)">
            <text class="phone-lbl">{{ $t('campusMerchant.customerPhoneLabel') }}：{{ o.customerPhone }}</text>
            <text class="phone-copy">⧉</text>
          </view>
          <view v-if="isMaskedPhone(o.customerPhone)" class="row phone-hint">
            <text class="phone-hint-txt">{{ $t('campusMerchant.customerPhoneMaskedHint') }}</text>
          </view>
          <view v-if="o.note" class="row note">
            <text class="note-txt">{{ $t('campusMerchant.noteLabel') }}：{{ o.note }}</text>
          </view>
          <view class="lines">
            <view v-for="(l, i) in o.lines" :key="i" class="line">
              <image v-if="l.image" class="l-img" :src="l.image" mode="aspectFill" />
              <text class="l-name">{{ l.name }}</text>
              <text class="l-qty">×{{ l.quantity }}</text>
            </view>
          </view>
          <view class="row foot">
            <text v-if="o.riderName" class="rider">{{ $t('campusMerchant.rider') }}{{ o.riderName }}</text>
            <text class="total">¥{{ fenToYuan(o.total) }}</text>
            <button
              class="act ghost" :disabled="printingId === o.id"
              @tap="reprint(o)"
            >{{ printingId === o.id ? $t('campusMerchant.printing') : $t('campusMerchant.printBtn') }}</button>
            <button
              v-if="tab === 'pending'"
              class="act" :disabled="actingId === o.id"
              @tap="accept(o)"
            >{{ $t('campusMerchant.accept') }}</button>
            <button
              v-else-if="tab === 'cooking'"
              class="act" :disabled="actingId === o.id"
              @tap="cookingDone(o)"
            >{{ $t('campusMerchant.cookingDone') }}</button>
            <template v-else-if="tab === 'pendingDispatch'">
              <button class="act" :disabled="actingId === o.id" @tap="pushExternal(o, 'dada')">
                {{ $t('campusMerchant.pushDada') }}
              </button>
              <button class="act ghost" :disabled="actingId === o.id" @tap="pushExternal(o, 'meituan')">
                {{ $t('campusMerchant.pushMeituan') }}
              </button>
            </template>
            <template v-else-if="tab === 'thirdParty'">
              <button class="act ghost" :disabled="actingId === o.id" @tap="cancelExternal(o)">
                {{ $t('campusMerchant.cancelExternal') }}
              </button>
            </template>
            <button
              v-else-if="tab === 'ownedPool'"
              class="act" :disabled="actingId === o.id"
              @tap="acceptOwned(o)"
            >{{ $t('campusMerchant.acceptOwned') }}</button>
            <template v-else-if="tab === 'ownedDispatched'">
              <button
                v-if="o.deliveryStatus === 'assigned'"
                class="act" :disabled="actingId === o.id"
                @tap="pickupOwned(o)"
              >{{ $t('campusMerchant.pickupOwned') }}</button>
              <button
                class="act" :disabled="actingId === o.id"
                @tap="openEvidence(o, 'owned')"
              >{{ $t('campusMerchant.markOwnedArrived') }}</button>
            </template>
            <button
              v-else-if="tab === 'merchantDelivering'"
              class="act" :disabled="actingId === o.id"
              @tap="openEvidence(o, 'merchant')"
            >{{ $t('campusMerchant.markHandoverArrived') }}</button>
            <!-- 商户无法自送：第一段转邻达帮骑手送到交接点，出餐完成后才放单 -->
            <button
              v-if="tab === 'pending' || tab === 'cooking'"
              class="act ghost request-owned" :disabled="actingId === o.id"
              @tap="requestOwned(o)"
            >{{ $t('campusMerchant.requestOwned') }}</button>
            <!-- 拒单/缺货：接单前与备餐中均可，二次确认后全额退款并取消（独立链，勿并入上方 v-else-if） -->
            <button
              v-if="tab === 'pending' || tab === 'cooking'"
              class="act ghost reject" :disabled="actingId === o.id"
              @tap="reject(o)"
            >{{ $t('campusMerchant.reject') }}</button>
          </view>
        </view>
      </view>
      <!-- 备餐汇总面板（§79）：待做份数 + 加料份数，底部一键复制备货清单 -->
      <view v-if="prepOpen" class="prep-mask" @tap="prepOpen = false">
        <view class="prep-sheet" @tap.stop>
          <view class="ps-head">
            <text class="ps-title">{{ $t('campusMerchant.prepTitle') }}</text>
            <text class="ps-close" @tap="prepOpen = false">✕</text>
          </view>
          <text class="ps-hint">{{ $t('campusMerchant.prepHint') }}</text>
          <!-- 自动刷新状态（§85）：面板打开时轮询，连续无变化自动降频 -->
          <text v-if="prepSyncText" class="ps-sync">{{ prepSyncText }}</text>
          <!-- 面板期间新增单（§117）：board 每 10s 刷新，新进的待接单/备餐中订单计入；点击直达「待接单」并立即刷新（§121） -->
          <text
            v-if="prepNewCount > 0"
            class="ps-new"
            @tap="jumpToPendingFromPrep"
          >{{ $t('campusMerchant.prepNewOrders').replace('{n}', String(prepNewCount)) }} · {{ $t('campusMerchant.prepNewGo') }}</text>
          <view v-if="prepBusy && !prepItems.length" class="ps-empty">{{ $t('campusMerchant.loading') }}</view>
          <view v-else-if="!prepItems.length" class="ps-empty">{{ $t('campusMerchant.prepEmpty') }}</view>
          <scroll-view v-else class="ps-list" scroll-y>
            <view v-for="it in prepItems" :key="it.name" class="ps-row">
              <view class="ps-main">
                <text class="ps-name">{{ it.name }}</text>
                <text v-if="it.addons.length" class="ps-addons">{{ addonText(it) }}</text>
              </view>
              <view class="ps-qty">
                <text class="ps-todo">×{{ it.todoQty }}</text>
                <text class="ps-done">{{ $t('campusMerchant.prepDoneTag').replace('{n}', String(it.doneQty)) }}</text>
              </view>
            </view>
          </scroll-view>
          <view class="ps-foot">
            <button class="ps-btn ghost" :disabled="prepBusy" @tap="loadPrep">{{ $t('campusMerchant.prepRefresh') }}</button>
            <button class="ps-btn" :disabled="!prepItems.length" @tap="copyPrep">{{ $t('campusMerchant.prepCopy') }}</button>
          </view>
        </view>
      </view>
      <!-- 云打印任务排障（§87）：最近 20 条留痕，失败行展示服务商原因并可单条重打 -->
      <view v-if="jobsOpen" class="prep-mask" @tap="jobsOpen = false">
        <view class="prep-sheet" @tap.stop>
          <view class="ps-head">
            <text class="ps-title">{{ $t('campusMerchant.printJobsTitle') }}</text>
            <text class="ps-close" @tap="jobsOpen = false">✕</text>
          </view>
          <text class="ps-hint">{{ $t('campusMerchant.printJobsHint') }}</text>
          <view v-if="jobsBusy && !printJobs.length" class="ps-empty">{{ $t('campusMerchant.loading') }}</view>
          <view v-else-if="!printJobs.length" class="ps-empty">{{ $t('campusMerchant.printJobsEmpty') }}</view>
          <scroll-view v-else class="ps-list" scroll-y>
            <view v-for="j in printJobs" :key="j.id" class="ps-row">
              <view class="ps-main">
                <text class="ps-name">{{ j.orderCode || $t('campusMerchant.printJobsTestJob') }}</text>
                <text class="ps-addons">{{ jobMeta(j) }}</text>
                <text v-if="j.errorMessage" class="pj-err">{{ j.errorMessage }}</text>
              </view>
              <view class="ps-qty">
                <text class="pj-tag" :class="j.status">{{ jobStatusText(j) }}</text>
                <button
                  v-if="j.orderId"
                  class="p-btn ghost pj-retry"
                  :disabled="jobReprinting === j.orderId"
                  @tap="reprintJob(j)"
                >{{ $t('campusMerchant.printJobsReprint') }}</button>
              </view>
            </view>
          </scroll-view>
          <view class="ps-foot">
            <button class="ps-btn ghost" :disabled="jobsBusy" @tap="loadPrintJobs">
              {{ $t('campusMerchant.printJobsRefresh') }}
            </button>
          </view>
        </view>
      </view>
      <!-- 交接取证（R1/R3）：送达交接点必须上传现场照片，作为丢餐/错拿争议证据 -->
      <view v-if="evidenceOpen" class="prep-mask" @tap="closeEvidence">
        <view class="prep-sheet" @tap.stop>
          <view class="ps-head">
            <text class="ps-title">{{ $t('campusMerchant.handoverEvidenceTitle') }}</text>
            <text class="ps-close" @tap="closeEvidence">✕</text>
          </view>
          <text class="ps-hint">
            {{ $t('campusMerchant.handoverEvidenceHint') }}<text v-if="evidenceOrder"> · {{ evidenceOrder.code }}</text>
          </text>
          <view class="ev-grid">
            <view v-for="(url, i) in evidencePhotos" :key="url" class="ev-item">
              <image class="ev-img" :src="url" mode="aspectFill" @tap="previewEvidence(url)" />
              <text class="ev-del" @tap="removeEvidence(i)">✕</text>
            </view>
            <view v-if="evidencePhotos.length < 6" class="ev-add" @tap="pickEvidence">
              <text class="ev-add-plus">＋</text>
              <text class="ev-add-txt">
                {{ evidenceUploading ? $t('campusMerchant.handoverEvidenceUploading') : $t('campusMerchant.handoverEvidenceAdd') }}
              </text>
            </view>
          </view>
          <view class="ps-foot">
            <button class="ps-btn ghost" :disabled="evidenceSubmitting" @tap="closeEvidence">
              {{ $t('campusMerchant.handoverEvidenceCancel') }}
            </button>
            <button
              class="ps-btn"
              :disabled="evidenceSubmitting || evidenceUploading || !evidencePhotos.length"
              @tap="confirmEvidence"
            >{{ $t('campusMerchant.handoverEvidenceSubmit') }}</button>
          </view>
        </view>
      </view>
      <!-- 退款面板（§77）：与对账页共用组件（同一套校验 + 同一 mutation） -->
      <RefundSheet :open="refundOpen" :target="refundTarget" @close="refundOpen = false" @done="onRefundDone" />
    </template>
  </view>
</template>

<script lang="ts" setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  campusMerchantAcceptOrder,
  campusMerchantAcceptOwned,
  campusMerchantAckUrge,
  campusMerchantBatchAcceptOrders,
  campusMerchantBatchCookingDoneOrders,
  campusMerchantBoard,
  campusMerchantCancelExternal,
  campusMerchantCloudPrint,
  campusMerchantCloudPrintTest,
  campusMerchantCompletedOrders,
  campusMerchantCookingDone,
  campusMerchantRequestOwned,
  campusMerchantDispatchExternal,
  campusMerchantMarkHandoverArrived,
  campusMerchantMarkOwnedArrived,
  campusMerchantMarkPrinted,
  campusMerchantPickupOwned,
  campusMerchantPrepSummary,
  campusMerchantPrintJobs,
  campusMerchantRejectOrder,
  campusMerchantSetPaused,
  type CampusMerchantBoard,
  type CampusPrepItem,
  type CampusPrintJob,
  type MerchantBoardOrder,
  type MerchantCompletedOrder,
} from '../../apis/campus';
import RefundSheet from '../../components/campus/RefundSheet.vue';
import { uploadAsset } from '../../apis/asset';
import { fenToYuan, fenToYuanFixed } from '../../utils/money';
import { loadLodop, printReceipt58 } from '../../utils/lodop';
import { maybeClosingReminder, transitionText } from '../../utils/closing-reminder';
import { graphQlErrorMsg } from '../../apis/client';
import { useLocaleStore } from '../../stores/localeStore';
import { usePermGuard } from '../../composables/usePermGuard';
import { fmtBeijing } from '../../utils/datetime'

usePermGuard('CampusMerchant');

const TABS = [
  { key: 'pending', label: 'campusMerchant.tabPending' },
  { key: 'cooking', label: 'campusMerchant.tabCooking' },
  { key: 'merchantDelivering', label: 'campusMerchant.tabMerchantDelivering' },
  { key: 'pendingDispatch', label: 'campusMerchant.tabPendingDispatch' },
  { key: 'thirdParty', label: 'campusMerchant.tabThirdParty' },
  { key: 'ownedPool', label: 'campusMerchant.tabOwnedPool' },
  { key: 'ownedDispatched', label: 'campusMerchant.tabOwnedDispatched' },
  { key: 'awaitingRider', label: 'campusMerchant.tabAwaiting' },
  { key: 'delivering', label: 'campusMerchant.tabDelivering' },
  { key: 'scheduled', label: 'campusMerchant.tabScheduled' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

const locale = useLocaleStore();
const loading = ref(true);
const board = ref<CampusMerchantBoard>({
  paused: false,
  openNow: false,
  businessHours: null,
  nextTransition: null,
  merchantConfirmEnabled: false,
  printMode: 'off',
  printProvider: 'local',
  cloudPrintConfigured: false,
  storeName: '',
  storePhone: null,
  pending: [],
  cooking: [],
  awaitingRider: [],
  delivering: [],
  pendingDispatch: [],
  thirdParty: [],
  ownedPool: [],
  ownedDispatched: [],
  merchantDelivering: [],
  scheduled: [],
  completedToday: 0,
  completedTodayAmount: 0,
  closedToday: false,
  closureNote: null,
  unfinishedOrders: 0,
  urgedCount: 0,
  dailyPushPending: false,
});
const tab = ref<TabKey>('pending');
// 批量接单/出餐（§73）：只有待接单/备餐中可多选；换栏清空，避免跨栏误操作
const picked = ref<string[]>([]);
const batchBusy = ref(false);
const pickableTab = computed(() => isPickable(tab.value));
const allPicked = computed(() => {
  const list = shownList.value;
  return list.length > 0 && list.every(o => picked.value.includes(o.id));
});
const actingId = ref('');
const printingId = ref(''); // 手动补打中的订单
const lastPendingCount = ref(0);
// 业务提示去重：只在对应计数「增加」时播一次，避免同一批催单/超时每轮重复播报
const lastUrgedCount = ref(0);
const lastOverdueCount = ref(0);
/** 自动开关门：下一次切换倒计时（营业时间外显示下次开门） */
const clockText = computed(() => transitionText(board.value.nextTransition));
const closingSoon = computed(() => {
  const n = board.value.nextTransition;
  return !!n && n.action === 'close' && n.inMinutes <= 15;
});
let timer: ReturnType<typeof setInterval> | null = null;
let reconnectTimer: ReturnType<typeof setInterval> | null = null;

/** 休业日未出餐提醒文案（§71）：今日休业（备注），仍有 N 单未出餐 */
const closedUnfinishedText = computed(() =>
  locale.t('campusMerchant.closedWithUnfinished')
    .replace('{note}', board.value.closureNote ? `（${board.value.closureNote}）` : '')
    .replace('{n}', String(board.value.unfinishedOrders)),
);

/** 今日待办（§83）：计数为 0 的项不显示；退款失败/出餐超时标红优先；日报未推送（§118）不计数 */
const todoChips = computed(() => {
  const b = board.value;
  const chips: Array<{ key: string; label: string; n: number | null; warn?: boolean }> = [];
  if (b.afterSalesPending > 0) chips.push({ key: 'afterSales', label: locale.t('campusMerchant.todoAfterSales'), n: b.afterSalesPending });
  if (b.urgedCount > 0) chips.push({ key: 'urged', label: locale.t('campusMerchant.todoUrged'), n: b.urgedCount });
  if (b.refundFailed > 0) chips.push({ key: 'refundFailed', label: locale.t('campusMerchant.todoRefundFailed'), n: b.refundFailed, warn: true });
  if (b.overdueOrders > 0) chips.push({ key: 'overdue', label: locale.t('campusMerchant.todoOverdue'), n: b.overdueOrders, warn: true });
  if (b.dailyPushPending) chips.push({ key: 'dailyPush', label: locale.t('campusMerchant.todoDailyPush'), n: null });
  return chips;
});

/** 待办项跳转：售后/退款失败 → 售后列表（失败单置顶），催单 → 对应栏，超时 → 出餐屏，日报未推送 → 经营设置 */
function goTodo(key: string) {
  if (key === 'afterSales' || key === 'refundFailed') return goAfterSales();
  if (key === 'urged') return goUrged();
  if (key === 'dailyPush') return goSettings();
  return goKitchen();
}

/** 点击休业提醒：跳到有未出餐订单的栏（优先待接单） */
function goUnfinished() {
  tab.value = board.value.pending.length ? 'pending' : 'cooking';
}

/** 点击催单提醒（§78）：跳到第一个含待处理催单的栏 */
function goUrged() {
  for (const t of TABS) {
    if (listOf(t.key).some(o => o.urged)) { switchTab(t.key); return; }
  }
}

/** 商家确认已看到顾客催单（§78）：仅解除本店提醒，骑手端催单标记不受影响 */
async function ackUrge(o: MerchantBoardOrder) {
  if (actingId.value) return;
  actingId.value = o.id;
  try {
    await campusMerchantAckUrge(o.id);
    o.urged = false;
    board.value.urgedCount = Math.max(0, board.value.urgedCount - 1);
    uni.showToast({ title: locale.t('campusMerchant.urgeAcked'), icon: 'success' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

// ===== 小票打印（C-Lodop）=====
// 增强版：串行队列防丢票、失败可见可重试、连接断开自动重探（商家可能刚开电脑/刚装服务）
const lodopReady = ref<'probing' | 'ok' | 'fail'>('probing');
const failedPrints = ref<Record<string, string>>({}); // orderId -> 失败原因（顶部条汇总 + 卡内徽标共用）
const printQueue: MerchantBoardOrder[] = [];
let printing = false;
const autoAttempted = new Set<string>(); // 会话内已尝试自动打印的订单（防失败循环重试）
/** onPaid 自动打印仅打 30min 内的新单，防存量未打单/历史单风暴 */
const AUTO_PRINT_WINDOW_MS = 30 * 60 * 1000;
/** 打印失败重试一次（3s 退避，打印机卡纸/瞬时离线多可恢复） */
const PRINT_RETRY_DELAY_MS = 3000;
/** 失败徽标阈值：新单超过该时长仍未打票即提示（正常出票在秒级） */
const UNPRINTED_ALERT_MS = 2 * 60 * 1000;
const failedCount = computed(() => Object.keys(failedPrints.value).length);
/** 打印通道（P1-4）：local 走前端 C-Lodop，其余由服务端直连云打印机 */
const isLocal = computed(() => board.value.printProvider === 'local');
const cloudTesting = ref(false);

/** 顶部打印条异常态：本地=服务未连上；云=账号/设备未配置 */
const printBad = computed(() =>
  isLocal.value ? lodopReady.value === 'fail' : !board.value.cloudPrintConfigured,
);

const printStatusText = computed(() => {
  if (board.value.printMode === 'off') return locale.t('campusMerchant.printModeOff');
  const mode = locale.t(printModeKey.value);
  if (!isLocal.value) {
    const provider = board.value.printProvider === 'feie'
      ? locale.t('campusMerchant.printProviderFeie')
      : locale.t('campusMerchant.printProviderYilianyun');
    const state = board.value.cloudPrintConfigured
      ? locale.t('campusMerchant.printCloudReady')
      : locale.t('campusMerchant.printCloudUnconfigured');
    return `${mode} · ${provider} · ${state}`;
  }
  if (lodopReady.value === 'probing') return locale.t('campusMerchant.printProbing');
  if (lodopReady.value === 'fail') return locale.t('campusMerchant.printOffline');
  return `${mode} · ${locale.t('campusMerchant.printConnected')}`;
});

/** 连接状态重探（商家装好/启动 C-Lodop 后点「重新连接」即可恢复，不用刷新页面） */
async function probePrinter(withToast = false) {
  lodopReady.value = 'probing';
  try {
    await loadLodop();
    lodopReady.value = 'ok';
    if (withToast) uni.showToast({ title: locale.t('campusMerchant.printConnected'), icon: 'none' });
    void flushQueue();
  } catch {
    lodopReady.value = 'fail';
    if (withToast) uni.showToast({ title: locale.t('campusMerchant.lodopMissing'), icon: 'none' });
  }
}

function showPrintHelp() {
  uni.showModal({
    title: locale.t('campusMerchant.printHelpTitle'),
    content: locale.t(isLocal.value ? 'campusMerchant.printHelpBody' : 'campusMerchant.printHelpCloudBody'),
    showCancel: false,
    confirmText: locale.t('campusMerchant.printHelpOk'),
  });
}

/** 未出票徽标：打印已启用、非终态、超阈值仍无打印回执 */
function isUnprinted(o: MerchantBoardOrder): boolean {
  if (board.value.printMode === 'off' || o.printedAt) return false;
  return Date.now() - new Date(o.createdAt).getTime() > UNPRINTED_ALERT_MS;
}

const printModeKey = computed(() =>
  board.value.printMode === 'onPaid' ? 'campusMerchant.printModeOnPaid'
  : board.value.printMode === 'onAccepted' ? 'campusMerchant.printModeOnAccepted'
  : 'campusMerchant.printModeOff',
);

const listOf = (key: TabKey): MerchantBoardOrder[] =>
  (board.value[key] as MerchantBoardOrder[]) ?? [];

/** 可多选的栏：仅待接单/备餐中支持批量状态机动作 */
function isPickable(key: TabKey): boolean {
  return key === 'pending' || key === 'cooking';
}

function switchTab(key: TabKey) {
  if (tab.value === key) return;
  tab.value = key;
  picked.value = [];
}

function isPicked(o: MerchantBoardOrder): boolean {
  return picked.value.includes(o.id);
}

function togglePick(o: MerchantBoardOrder) {
  const i = picked.value.indexOf(o.id);
  if (i >= 0) picked.value.splice(i, 1);
  else picked.value.push(o.id);
}

function togglePickAll() {
  // 全选只作用于当前可见单（§74）：筛选/分组后的列表，避免把隐藏单一起选中
  const list = shownList.value;
  picked.value = allPicked.value ? [] : list.map(o => o.id);
}

// ===== 订单检索 / 筛选 / 按楼栋分组（§74）=====
// 关键词一次匹配多字段（单号含后 4/8 位、楼栋、区域、备注、脱敏手机号数字段）；
// 区域另设 chips，分组开关只影响展示顺序，均不改变后端查询（看板本就只拉活跃单）。
const kw = ref('');
const activeZone = ref('');
const groupByBuilding = ref(false);
const filterActive = computed(() => !!kw.value.trim() || !!activeZone.value);
/** 区域 chips：取自当前栏全量单（不受自身筛选影响，避免选中后 chip 消失） */
const zones = computed(() => Array.from(new Set(listOf(tab.value).map(o => o.zone).filter(Boolean))));
/** 关键词匹配：脱敏号里的星号段无法匹配（明文不出服务端），只比对可见数字 */
function matchKeyword(o: MerchantBoardOrder): boolean {
  const k = kw.value.trim().toLowerCase();
  if (!k) return true;
  if (o.code.toLowerCase().includes(k)) return true;
  if (o.building && o.building.toLowerCase().includes(k)) return true;
  if (o.zone && o.zone.toLowerCase().includes(k)) return true;
  if (o.note && o.note.toLowerCase().includes(k)) return true;
  const digits = k.replace(/\D/g, '');
  if (digits) {
    const phoneDigits = (o.customerPhone ?? '').replace(/\D/g, '');
    if (phoneDigits && phoneDigits.includes(digits)) return true;
  }
  return false;
}
/** 当前栏可见单：区域 + 关键词过滤后结果（批量全选/计数/空态均以此为准） */
const shownList = computed(() =>
  listOf(tab.value).filter(o => (!activeZone.value || o.zone === activeZone.value) && matchKeyword(o)),
);
const searchCountText = computed(() =>
  locale.t('campusMerchant.searchCount')
    .replace('{n}', String(shownList.value.length))
    .replace('{m}', String(listOf(tab.value).length)),
);
/** 分组渲染：关闭时单组（无组头），开启时按 区域+楼栋 分组、最早等待久的排前 */
const groups = computed(() => {
  const list = shownList.value;
  if (!groupByBuilding.value) {
    return [{ key: '__all', label: '', orders: list, waitMin: null as number | null }];
  }
  const map = new Map<string, MerchantBoardOrder[]>();
  for (const o of list) {
    const key = `${o.zone}|${o.building}`;
    const arr = map.get(key);
    if (arr) arr.push(o);
    else map.set(key, [o]);
  }
  return [...map.entries()]
    .map(([key, orders]) => {
      const oldest = Math.min(...orders.map(o => new Date(o.createdAt).getTime()));
      return {
        key,
        label: `${orders[0].zone} ${orders[0].building}`.trim(),
        orders,
        // 组内最早一单已等待分钟数：数字越大越该先做，故按此降序排
        waitMin: Math.max(0, Math.floor((Date.now() - oldest) / 60_000)),
      };
    })
    .sort((a, b) => b.waitMin - a.waitMin);
});

/** 过滤条件变化即清空勾选：避免勾中后切筛选把隐藏单一起提交 */
watch([kw, activeZone], () => {
  picked.value = [];
});

function setZone(z: string) {
  if (z === activeZone.value) return;
  activeZone.value = z;
}

function toggleGroup() {
  groupByBuilding.value = !groupByBuilding.value;
  picked.value = [];
}

function clearFilters() {
  kw.value = '';
  activeZone.value = '';
  picked.value = [];
}

/** 号码保护中（后端只回脱敏号，含 *）：提示不可拨打，避免商家误以为能直拨 */
function isMaskedPhone(v?: string | null): boolean {
  return !!v && v.includes('*');
}

/** 点击卡片脱敏号复制：便于电话对单（复制的是脱敏文本，不产生明文泄露） */
function copyPhone(o: MerchantBoardOrder) {
  if (!o.customerPhone) return;
  uni.setClipboardData({
    data: o.customerPhone,
    success: () => uni.showToast({ title: locale.t('campusMerchant.copyDone'), icon: 'none' }),
  });
}

function hhmm(iso: string): string {
  return fmtBeijing(iso, 'hm');
}

function fullTime(iso: string): string {
  return fmtBeijing(iso, 'datetime');
}

function receiptLabels() {
  return {
    orderNo: locale.t('campusMerchant.receiptOrderNo'),
    time: locale.t('campusMerchant.receiptTime'),
    route: locale.t('campusMerchant.receiptRoute'),
    slot: locale.t('campusMerchant.receiptSlot'),
    note: locale.t('campusMerchant.receiptNote'),
    subtotal: locale.t('campusMerchant.receiptSubtotal'),
    deliveryFee: locale.t('campusMerchant.receiptDeliveryFee'),
    total: locale.t('campusMerchant.receiptTotal'),
    thanks: locale.t('campusMerchant.receiptThanks'),
  };
}

/** 打印一张小票：成功后回写 waimaiPrintedAt（本地同步更新，省一次轮询） */
async function printOne(o: MerchantBoardOrder, withToast: boolean): Promise<boolean> {
  printingId.value = o.id;
  try {
    if (!isLocal.value) {
      // 云打印（P1-4）：后端签名直连服务商，成功后由后端回写 printedAt（无需再调 markPrinted）
      const r = await campusMerchantCloudPrint(o.id);
      if (!r.ok) throw new Error(r.error || locale.t('campusMerchant.printFailed'));
    } else {
      await printReceipt58(
        {
          storeName: board.value.storeName,
          storePhone: board.value.storePhone,
          code: o.code,
          createdAt: o.createdAt,
          createdAtText: fullTime(o.createdAt),
          zone: o.zone,
          building: o.building,
          slotText: o.slotText,
          route: o.route,
          note: o.note,
          lines: o.lines,
          shipping: o.shipping,
          total: o.total,
        },
        receiptLabels(),
      );
      try {
        await campusMerchantMarkPrinted(o.id);
      } catch { /* 回执失败不阻塞（下次补打以 printedAt 为准） */ }
    }
    o.printedAt = new Date().toISOString();
    delete failedPrints.value[o.id];
    if (withToast) uni.showToast({ title: locale.t('campusMerchant.printOk'), icon: 'success' });
    return true;
  } catch (err: any) {
    // 失败留痕：顶部状态条汇总 + 订单卡「未出票」徽标，商家可一键重试/补打
    failedPrints.value[o.id] = graphQlErrorMsg(err, locale.t('campusMerchant.printFailed'));
    if (withToast) {
      uni.showToast({ title: failedPrints.value[o.id], icon: 'none' });
    }
    return false;
  } finally {
    printingId.value = '';
  }
}

const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));

/** 入队打印（串行）：多单同时到达时逐张出票，避免并发抢占 C-Lodop 丢票 */
function enqueuePrint(o: MerchantBoardOrder, withToast = false) {
  if (o.printedAt) return;
  if (printQueue.some(q => q.id === o.id)) return;
  if (isLocal.value && lodopReady.value !== 'ok') {
    failedPrints.value[o.id] = locale.t('campusMerchant.printOffline');
    return;
  }
  if (!isLocal.value && !board.value.cloudPrintConfigured) {
    failedPrints.value[o.id] = locale.t('campusMerchant.printCloudUnconfigured');
    return;
  }
  printQueue.push(o);
  if (withToast) void flushQueue(true);
  else void flushQueue();
}

/** 消费打印队列：失败退避重试一次，仍失败留痕等人工重试 */
async function flushQueue(withToast = false) {
  if (printing) return;
  printing = true;
  try {
    while (printQueue.length) {
      const o = printQueue.shift()!;
      if (o.printedAt) continue;
      const ok = await printOne(o, withToast);
      if (!ok && (isLocal.value ? lodopReady.value === 'ok' : board.value.cloudPrintConfigured)) {
        await sleep(PRINT_RETRY_DELAY_MS);
        await printOne(o, false);
      }
    }
  } finally {
    printing = false;
  }
}

/** 重试全部失败单（顶部状态条按钮；打印服务未恢复时禁用） */
async function retryFailed() {
  if (isLocal.value && lodopReady.value !== 'ok') {
    uni.showToast({ title: locale.t('campusMerchant.lodopMissing'), icon: 'none' });
    return;
  }
  const ids = Object.keys(failedPrints.value);
  const all = TABS.flatMap(t => listOf(t.key));
  const targets = ids.map(id => all.find(o => o.id === id)).filter(Boolean) as MerchantBoardOrder[];
  for (const o of targets) enqueuePrint(o);
  await flushQueue(true);
}

/** 手动补打（任意 tab，不受 30min 限制；失败单也走此路径重置状态） */
async function reprint(o: MerchantBoardOrder) {
  if (printingId.value) return;
  if (isLocal.value && lodopReady.value === 'fail') {
    uni.showToast({ title: locale.t('campusMerchant.lodopMissing'), icon: 'none' });
    void probePrinter(true); // 顺手重探：商家可能刚启动服务
    return;
  }
  enqueuePrint(o, true);
}

/** 云打印连通性测试（P1-4）：验证账号/设备/密钥，不占用订单 */
async function testCloudPrint() {
  if (cloudTesting.value) return;
  cloudTesting.value = true;
  try {
    const r = await campusMerchantCloudPrintTest();
    uni.showToast({
      title: r.ok ? locale.t('campusMerchant.printTestOk') : r.error || locale.t('campusMerchant.printFailed'),
      icon: r.ok ? 'success' : 'none',
    });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.printFailed')), icon: 'none' });
  } finally {
    cloudTesting.value = false;
  }
}

/** ===== 云打印任务排障（§87）：最近留痕 + 失败原因 + 单条重打 ===== */
const jobsOpen = ref(false);
const jobsBusy = ref(false);
const printJobs = ref<CampusPrintJob[]>([]);
const jobReprinting = ref<string | null>(null);
const JOB_TRIGGER_KEY: Record<string, string> = {
  auto: 'campusMerchant.printJobsTriggerAuto',
  manual: 'campusMerchant.printJobsTriggerManual',
  test: 'campusMerchant.printJobsTriggerTest',
};

function jobStatusText(j: CampusPrintJob): string {
  if (j.status === 'ok') return locale.t('campusMerchant.printJobsOk');
  if (j.status === 'failed') return locale.t('campusMerchant.printJobsFailed');
  return j.status;
}

/** 一行副标题：服务商 · 触发方式 · 联数 · 耗时 · 时间（干跑/失败原因另起一行） */
function jobMeta(j: CampusPrintJob): string {
  const parts = [
    j.provider,
    locale.t(JOB_TRIGGER_KEY[j.triggerType] ?? 'campusMerchant.printJobsTriggerManual'),
    `${j.copies} ${locale.t('campusMerchant.printJobsCopiesUnit')}`,
  ];
  if (j.durationMs !== null) parts.push(`${j.durationMs}ms`);
  if (j.dryRun) parts.push(locale.t('campusMerchant.printJobsDryRun'));
  parts.push(hhmm(j.createdAt));
  return parts.join(' · ');
}

async function loadPrintJobs() {
  if (jobsBusy.value) return;
  jobsBusy.value = true;
  try {
    printJobs.value = await campusMerchantPrintJobs(20);
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.printFailed')), icon: 'none' });
  } finally {
    jobsBusy.value = false;
  }
}

function openPrintJobs() {
  jobsOpen.value = true;
  void loadPrintJobs();
}

/** 单条重打：按任务所属订单重新走一次云打印（成功由后端回写 printedAt） */
async function reprintJob(j: CampusPrintJob) {
  if (!j.orderId || jobReprinting.value) return;
  jobReprinting.value = j.orderId;
  try {
    const r = await campusMerchantCloudPrint(j.orderId);
    uni.showToast({
      title: r.ok ? locale.t('campusMerchant.printJobsReprintOk') : r.error || locale.t('campusMerchant.printFailed'),
      icon: r.ok ? 'success' : 'none',
    });
    void loadPrintJobs();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.printFailed')), icon: 'none' });
  } finally {
    jobReprinting.value = null;
  }
}

/** onPaid 自动打印：轮询发现未打新单即入队（串行出票，失败退避重试一次） */
function autoPrint(b: CampusMerchantBoard) {
  if (b.printMode !== 'onPaid') return;
  const candidates = [...b.pending, ...b.cooking, ...b.awaitingRider, ...b.delivering].filter(o => {
    if (o.printedAt || autoAttempted.has(o.id)) return false;
    return Date.now() - new Date(o.createdAt).getTime() < AUTO_PRINT_WINDOW_MS;
  });
  if (!candidates.length) return;
  for (const o of candidates) {
    autoAttempted.add(o.id);
    enqueuePrint(o);
  }
}

/**
 * 新单播报三级兜底：预录语音 → 中文合成 → 蜂鸣（H5 HTMLAudio / Web Audio）
 * 唯一判据是「真的出声」：安卓常出现「能列出 zh 发音人但语音数据未下载」，
 * 因此发音人只作为降级条件，不作成功条件；预录音频以 playing 事件为准。
 */
let audioCtx: any = null;
const audioUnlocked = ref(false);
const VOICE_PREF_KEY = 'wa_voice_alert';
const voiceEnabled = ref(loadVoicePref());
let notifyAsked = false;

/** 预录语音清单：放在 src/static/audio/merchant/，线上为 /guanli/static/audio/merchant/；缺失时自然 404 降级 */
const VOICE_FILES = {
  'new-order-1': 'static/audio/merchant/new-order-1.mp3',
  'new-order-2': 'static/audio/merchant/new-order-2.mp3',
  'new-order-many': 'static/audio/merchant/new-order-many.mp3',
  urge: 'static/audio/merchant/urge.mp3',
  'timeout-warn': 'static/audio/merchant/timeout-warn.mp3',
  arrived: 'static/audio/merchant/arrived.mp3',
} as const;
type VoiceKey = keyof typeof VOICE_FILES;
const VOICE_KEYS = Object.keys(VOICE_FILES) as VoiceKey[];
/** 模板用的试听顺序（1 单 → 2 单 → 多单 → 催单 → 超时 → 到店） */
const voiceKeys = VOICE_KEYS;

/** 新订单类可互相降级：1 单无替补；2 单 → 多单 → 1 单；多单 → 1 单 */
const NEW_ORDER_KEYS: VoiceKey[] = ['new-order-1', 'new-order-2', 'new-order-many'];
const NEW_ORDER_FALLBACKS: Partial<Record<VoiceKey, VoiceKey[]>> = {
  'new-order-2': ['new-order-many', 'new-order-1'],
  'new-order-many': ['new-order-1'],
};

/** 一批新增 N 单只播一次：1 单 / 2 单 / ≥3 单 三种文案 */
function newOrderKey(count: number): VoiceKey {
  if (count >= 3) return 'new-order-many';
  if (count === 2) return 'new-order-2';
  return 'new-order-1';
}

/** 静音 WAV（仅用于手势内取得 <audio> 播放许可，不参与播报） */
const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';

/** 中文发音人检测状态：checking 检测中 / ok 已检测到 / missing 未检测到 */
const zhVoiceStatus = ref<'checking' | 'ok' | 'missing'>('checking');
let zhVoice: any = null;
let zhVoiceListenTimer: ReturnType<typeof setTimeout> | null = null;
let zhVoiceRetryTimer: ReturnType<typeof setTimeout> | null = null;

/** 预录提示音可用性：checking 探测中 / ready 至少一条新订单录音可下载 / missing 均不可用 */
const audioStatus = ref<'checking' | 'ready' | 'missing'>('checking');
/** 逐条可用性（测试播报按条列出，避免把缺失的录音当成就绪） */
const audioReadyMap = ref<Record<VoiceKey, boolean>>({
  'new-order-1': false, 'new-order-2': false, 'new-order-many': false,
  urge: false, 'timeout-warn': false, arrived: false,
});

/** 微信内置浏览器：音频播放限制更严，提示改用系统浏览器 */
const isWeChat = (() => {
  try {
    return /MicroMessenger/i.test((window as any).navigator?.userAgent || '');
  } catch {
    return false;
  }
})();

/** 试听条上的中文名（按 key 取 locale，缺 key 时退回英文名） */
const VOICE_LABEL_KEYS: Record<VoiceKey, string> = {
  'new-order-1': 'campusMerchant.voiceKeyNew1',
  'new-order-2': 'campusMerchant.voiceKeyNew2',
  'new-order-many': 'campusMerchant.voiceKeyMany',
  urge: 'campusMerchant.voiceKeyUrge',
  'timeout-warn': 'campusMerchant.voiceKeyTimeout',
  arrived: 'campusMerchant.voiceKeyArrived',
};
function voiceLabel(key: VoiceKey): string {
  return locale.t(VOICE_LABEL_KEYS[key]);
}

/** 探测六条预录语音能否下载（只发 HEAD，不触发播放，也不占用自动播放配额） */
async function checkPrerecorded() {
  audioStatus.value = 'checking';
  const base = assetBase();
  const results = await Promise.all(
    VOICE_KEYS.map(async (k): Promise<[VoiceKey, boolean]> => {
      try {
        const r = await fetch(`${base}/${VOICE_FILES[k]}`, { method: 'HEAD', cache: 'no-store' });
        return [k, r.ok];
      } catch {
        return [k, false];
      }
    }),
  );
  const map = { ...audioReadyMap.value };
  for (const [k, ok] of results) map[k] = ok;
  audioReadyMap.value = map;
  // 新订单三类只要有一条能播就算「提示音就绪」，避免单条重录时整行变红
  audioStatus.value = NEW_ORDER_KEYS.some((k) => map[k]) ? 'ready' : 'missing';
}

/** 状态行区分「文件就绪」与「当前被浏览器拦截」：拦截是可恢复的，要给出动作 */
const voiceStatusText = computed(() => {
  if (playbackBlocked.value) return locale.t('campusMerchant.voiceStatusBlocked');
  if (audioStatus.value === 'ready') return locale.t('campusMerchant.voiceStatusAudioReady');
  if (audioStatus.value === 'checking' && zhVoiceStatus.value === 'checking') {
    return locale.t('campusMerchant.voiceChecking');
  }
  if (zhVoiceStatus.value === 'ok') return locale.t('campusMerchant.voiceStatusVoiceOnly');
  return locale.t('campusMerchant.voiceStatusNone');
});

const voiceStatusLevel = computed(() => {
  if (playbackBlocked.value) return 'warn';
  if (audioStatus.value === 'ready') return 'ok';
  if (zhVoiceStatus.value === 'ok') return 'warn';
  return 'bad';
});

/** 引导文案：被拦截时给出恢复动作；微信常驻；提示音文件缺失时提示检查网络 */
const voiceHint = computed(() => {
  if (playbackBlocked.value) return locale.t('campusMerchant.voiceHintBlocked');
  if (isWeChat) return locale.t('campusMerchant.voiceHintWechat');
  if (audioStatus.value === 'missing') return locale.t('campusMerchant.voiceHintMissing');
  return '';
});

/** H5 静态资源根路径（部署在 /guanli/ 下，与 openManual 同口径） */
function assetBase(): string {
  try {
    const base = (location.pathname.match(/^.*\/guanli\/?/) || ['/guanli/'])[0].replace(/\/$/, '');
    return location.origin + base;
  } catch {
    return '/guanli';
  }
}

/** 选取可用中文发音人：zh-CN → zh-Hans → 任意 zh（zh_CN / zh / zh-TW / zh-HK…），跳过空 name */
function pickZhVoice(): any {
  try {
    const voices: any[] = (window as any).speechSynthesis?.getVoices?.() || [];
    const usable = voices.filter((v: any) => v && String(v.name || '').trim() !== '');
    const langOf = (v: any) => String(v.lang || '').replace(/_/g, '-').toLowerCase();
    return usable.find((v: any) => langOf(v) === 'zh-cn')
      || usable.find((v: any) => langOf(v) === 'zh-hans' || langOf(v).startsWith('zh-hans'))
      || usable.find((v: any) => langOf(v).startsWith('zh'))
      || null;
  } catch {
    return null;
  }
}

/** 重新探测并落状态；返回是否可用 */
function applyZhVoice(): boolean {
  const v = pickZhVoice();
  zhVoice = v;
  if (v) {
    zhVoiceStatus.value = 'ok';
    return true;
  }
  zhVoiceStatus.value = 'missing';
  return false;
}

/**
 * 检测中文发音人：首次 getVoices 常返回空，等 voiceschanged（最多 2 秒），
 * 再补一次 500ms 重读（部分安卓 WebView 只晚到、不派发事件）
 */
function initZhVoice() {
  zhVoiceStatus.value = 'checking';
  if (applyZhVoice()) return;
  const syn = (window as any).speechSynthesis;
  if (!syn) {
    zhVoiceStatus.value = 'missing';
    return;
  }
  const onChanged = () => {
    if (zhVoiceListenTimer) {
      clearTimeout(zhVoiceListenTimer);
      zhVoiceListenTimer = null;
    }
    try {
      syn.removeEventListener?.('voiceschanged', onChanged);
    } catch {
      // 老 WebView 无 removeEventListener，忽略
    }
    if (applyZhVoice()) return;
    // 事件来了但列表仍空：500ms 后补读一次
    zhVoiceRetryTimer = setTimeout(() => applyZhVoice(), 500);
  };
  try {
    syn.addEventListener?.('voiceschanged', onChanged);
  } catch {
    // 监听不可用：只能靠下面的定时重读
  }
  zhVoiceListenTimer = setTimeout(onChanged, 2000);
}

/** 回前台：重查发音人/提示音，重新申请常亮，并检查被后台挂起的队列（TTL 在 drain 内判断） */
function onPageVisible() {
  if (typeof document === 'undefined') return;
  if (document.visibilityState === 'hidden') {
    // 后台/锁屏：消息留在队列里并记下隐藏时间点，不在此刻丢弃
    for (const j of voiceQueue) if (!j.hiddenAt) j.hiddenAt = Date.now();
    releaseWakeLock();
    return;
  }
  const had = zhVoiceStatus.value;
  if (!applyZhVoice() && had === 'checking') initZhVoice();
  void checkPrerecorded();
  try {
    const ctx = ensureAudioCtx();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch {
    // 恢复失败不影响下一轮播报降级
  }
  void acquireWakeLock();
  void drainVoiceQueue();
}

function loadVoicePref(): boolean {
  try {
    const v = uni.getStorageSync(VOICE_PREF_KEY);
    if (v === '' || v === null || v === undefined) return true;
    return v !== false && v !== 'false';
  } catch {
    return true;
  }
}

function ensureAudioCtx(): any {
  if (audioCtx) return audioCtx;
  const AC = (window as any).AudioContext || (window as any).webkitAudioContext;
  if (!AC) return null;
  try {
    audioCtx = new AC();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

/** 手势解锁：恢复 AudioContext、按需刷新播放许可、申请通知权限，并补播被拦队列 */
function unlockAudio() {
  onUserGesture();
}

/** ===== 播放链路：单例 <audio> + 串行优先级队列（解决安卓"时好时坏"） ===== */
/** 全站只用一个播放器：并发 new Audio 会互相打断，且许可按元素/文档计算 */
let player: HTMLAudioElement | null = null;
/** 当前是否被浏览器拦在门外（需要一次用户手势才能恢复） */
const playbackBlocked = ref(false);
/** 播放器是否正在出声（用于跳过保活、避免打断当前播报） */
let playerBusy = false;

function getPlayer(): HTMLAudioElement {
  if (!player) {
    player = new Audio();
    player.preload = 'auto';
    player.setAttribute?.('playsinline', 'true');
    player.src = SILENT_WAV;
  }
  return player;
}

/** 播报记录：最近 20 条，可复制，用于定位"时好时坏" */
type VoiceLogResult = 'playing' | 'blocked' | 'timeout' | 'error' | 'beep' | 'synth' | 'dropped_background';
interface VoiceLogRow { at: number; key: VoiceKey; result: VoiceLogResult; gesture: boolean; }
const VOICE_LOG_MAX = 20;
const voiceLog = ref<VoiceLogRow[]>([]);

function fmtClock(ts: number): string {
  return fmtBeijing(ts, 'hms');
}

function voiceLogLine(r: VoiceLogRow): string {
  const who = r.gesture ? locale.t('campusMerchant.voiceLogGesture') : locale.t('campusMerchant.voiceLogAuto');
  return `${fmtClock(r.at)} ${r.key} ${r.result} ${who}`;
}

function logVoice(key: VoiceKey, result: VoiceLogResult, gesture: boolean) {
  voiceLog.value = [{ at: Date.now(), key, result, gesture }, ...voiceLog.value].slice(0, VOICE_LOG_MAX);
}

/** 播报记录里结果的短标签（面板展示用） */
const VOICE_RESULT_KEYS: Record<VoiceLogResult, string> = {
  playing: 'campusMerchant.voiceResultPlaying',
  synth: 'campusMerchant.voiceResultSynth',
  blocked: 'campusMerchant.voiceResultBlocked',
  timeout: 'campusMerchant.voiceResultTimeout',
  error: 'campusMerchant.voiceResultError',
  beep: 'campusMerchant.voiceResultBeep',
  dropped_background: 'campusMerchant.voiceResultDropped',
};
function voiceResultLabel(r: VoiceLogResult): string {
  return locale.t(VOICE_RESULT_KEYS[r]);
}

/** 复制播报记录：优先 uni 剪贴板，失败回退 navigator.clipboard */
function copyVoiceLog() {
  const text = voiceLog.value.map(voiceLogLine).join('\n') || locale.t('campusMerchant.voiceLogEmpty');
  try {
    uni.setClipboardData({ data: text });
  } catch {
    try {
      (navigator as any).clipboard?.writeText?.(text);
    } catch {
      // 无剪贴板权限时忽略，用户仍可截图
    }
  }
}

/**
 * 保活：用「独立的一次性元素」在用户手势里静音播 0.1 秒刷新文档播放许可。
 * 绝不复用主播放器——否则会和同一手势里的真实播报争用元素、导致第一条被 pause/换源。
 */
let keepAliveEl: HTMLAudioElement | null = null;
async function warmPlaybackPermission() {
  try {
    const a = keepAliveEl || (keepAliveEl = new Audio());
    a.preload = 'auto';
    a.src = SILENT_WAV;
    a.muted = false;
    a.volume = 1;
    const p = a.play();
    if (p && typeof p.then === 'function') await p.catch(() => {});
    setTimeout(() => {
      try {
        a.pause();
      } catch {
        // 元素已释放无需处理
      }
    }, 100);
  } catch {
    // 无 Audio 环境：真实播报会走 blocked/error 分支
  }
}

/** 保活只做两次：首次交互、以及上次播放被拦之后；其余交互只补播队列 */
let permissionWarmed = false;

/** 每次用户交互：恢复 AudioContext、必要时保活，并补播被拦截的队列 */
function onUserGesture() {
  // 必须在 markGesture 清标记之前读拦截状态，决定这一下是否要重新取得许可
  const wasBlocked = playbackBlocked.value;
  markGesture();
  requestNotifyPermission();
  if (!permissionWarmed || wasBlocked) {
    permissionWarmed = true;
    void warmPlaybackPermission().then(() => void drainVoiceQueue());
    return;
  }
  void drainVoiceQueue();
}

/** 唤醒锁：工作台可见时保持屏幕常亮，隐藏时释放；失败静默 */
let wakeLock: any = null;
async function acquireWakeLock() {
  try {
    const wl = (navigator as any).wakeLock;
    if (!wl || document.visibilityState !== 'visible' || wakeLock) return;
    wakeLock = await wl.request('screen');
    wakeLock?.addEventListener?.('release', () => {
      wakeLock = null;
    });
  } catch {
    // 不支持或被拒：不影响播报
  }
}
function releaseWakeLock() {
  try {
    wakeLock?.release?.();
  } catch {
    // 已释放
  }
  wakeLock = null;
}

function requestNotifyPermission() {
  if (notifyAsked) return;
  notifyAsked = true;
  try {
    const N = (window as any).Notification;
    if (!N || N.permission !== 'default') return;
    N.requestPermission();
  } catch {
    // 浏览器不支持或用户拒绝：静默回退
  }
}

/** 语音播报开关：localStorage 记忆，默认开启 */
function toggleVoice() {
  voiceEnabled.value = !voiceEnabled.value;
  try {
    uni.setStorageSync(VOICE_PREF_KEY, voiceEnabled.value);
  } catch {
    // 存储不可用不影响本次会话
  }
  // 本次点击本身即手势，开启时直接解锁，无需再等下一次点击
  if (voiceEnabled.value && !audioUnlocked.value) unlockAudio();
}

/**
 * 中文合成语音：resolve true 表示「真的开始播」。
 * - 无可用中文发音人 → false，交给预录音频；
 * - speak 抛错 / onerror（引擎缺失、被策略拦截）/ 3 秒内既没在播也没排队 → false，继续降级。
 */
function speakByTTS(count: number): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    let watchdog: ReturnType<typeof setTimeout> | null = null;
    const done = (ok: boolean) => {
      if (settled) return;
      settled = true;
      if (watchdog) clearTimeout(watchdog);
      resolve(ok);
    };
    try {
      const syn = (window as any).speechSynthesis;
      const Utter = (window as any).SpeechSynthesisUtterance;
      if (!syn || !Utter || !zhVoice) return done(false);
      const text = count > 1
        ? locale.t('campusMerchant.voiceNewOrderMany').replace('{n}', String(count))
        : locale.t('campusMerchant.voiceNewOrder');
      try {
        syn.cancel();
      } catch {
        // 未在播时可忽略
      }
      const u = new Utter(text);
      u.lang = zhVoice.lang || 'zh-CN';
      u.voice = zhVoice;
      u.onstart = () => done(true);
      u.onend = () => done(true); // 极短文本可能不触发 onstart
      u.onerror = () => done(false);
      // 引擎被禁用/静音时 speaking 会一直是 false，3 秒看门狗判失败
      watchdog = setTimeout(() => {
        if (!syn.speaking && !syn.pending) done(false);
      }, 3000);
      if (syn.paused) {
        try {
          syn.resume();
        } catch {
          // 忽略
        }
      }
      syn.speak(u);
    } catch {
      done(false);
    }
  });
}

/** ===== 预录播放：单例元素 + 串行优先级队列（解决安卓「一会能播一会不播」） ===== */

/** 同一 key 30 秒内只播一次（手动试听/测试不受限） */
const VOICE_DEDUPE_MS = 30 * 1000;
/** 后台补播有效期：隐藏 ≤2 分钟回前台补播一次，超过丢弃并留痕 */
const BG_TTL_MS = 120 * 1000;

type VoiceOutcome = 'playing' | 'synth' | 'beep' | 'blocked' | 'dropped_background' | 'skipped';

interface VoiceJob {
  key: VoiceKey;
  count: number;
  /** 是否用户手势内触发（试听/测试）：旁路去重，结果用于 toast */
  gesture: boolean;
  /** 0 = 新订单类（优先），1 = 提示类 */
  priority: number;
  /** 页面隐藏时的时间点；null 表示在前台/已回到前台 */
  hiddenAt: number | null;
  resolve: (r: VoiceOutcome) => void;
}

const voiceQueue: VoiceJob[] = [];
let queueDraining = false;
/** play() 被浏览器拒绝后置位：等下一次用户手势再继续，期间消息不丢 */
let blockedAwaitGesture = false;
const lastVoiceAt: Partial<Record<VoiceKey, number>> = {};
/** 每次 attemptPlay 自增：被试听抢占的旧尝试不得再 pause / 抢回调 */
let playToken = 0;
/** 队列代次：试听抢占时自增，旧任务在 await 回来后据此放弃降级链 */
let queueEpoch = 0;
/** 试听/测试正在直接播放：期间队列暂停消费，播完再继续 */
let directPlaying = false;
/** 当前正在等待 ended 的收尾函数：被抢占时立即结束，队列才不会卡 8 秒 */
let endCurrentPlayback: (() => void) | null = null;

/** 手势信号：恢复 AudioContext、解除拦截标记；不 await 异步播放，保证后续 play() 仍在手势栈内 */
function markGesture() {
  audioUnlocked.value = true;
  blockedAwaitGesture = false;
  playbackBlocked.value = false;
  try {
    const ctx = ensureAudioCtx();
    if (ctx && ctx.state === 'suspended') void ctx.resume();
  } catch {
    // 无 Web Audio 环境不影响预录播放
  }
}

/**
 * 在单例元素上尝试播一条，只认 onplaying 为「真出声」：
 * play() resolve 只代表开始取数据，安卓随后可能静默，不能当成功。
 */
function attemptPlay(url: string): Promise<'playing' | 'blocked' | 'timeout' | 'error'> {
  const token = ++playToken;
  return new Promise((resolve) => {
    const a = getPlayer();
    let settled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = (r: 'playing' | 'blocked' | 'timeout' | 'error') => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      // 已被试听抢占：旧尝试只解除自己的 Promise，绝不再 pause / 清回调（那会打断新播放）
      if (token !== playToken) {
        resolve('timeout');
        return;
      }
      a.onplaying = null;
      a.onerror = null;
      if (r !== 'playing') {
        playerBusy = false;
        try {
          a.pause();
        } catch {
          // 未开始播放时 pause 无副作用
        }
      }
      resolve(r);
    };
    try {
      a.muted = false;
      a.volume = 1;
      a.onplaying = () => finish('playing');
      a.onerror = () => finish('error');
      a.src = url;
      playerBusy = true;
      // 4 秒内没有 playing 即判失败（文件缺失会立刻 onerror，不会白等）
      timer = setTimeout(() => finish('timeout'), 4000);
      const p = a.play();
      if (p && typeof p.then === 'function') {
        p.catch((err: any) => {
          const name = String(err?.name || '');
          finish(name === 'NotAllowedError' ? 'blocked' : 'error');
        });
      }
    } catch (err: any) {
      finish(String(err?.name || '') === 'NotAllowedError' ? 'blocked' : 'error');
    }
  });
}

/** 等这一条真正播完（ended）；8 秒兜底，避免元素异常把整条队列卡死 */
function waitPlaybackEnd(): Promise<void> {
  const a = getPlayer();
  return new Promise((resolve) => {
    let done = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      a.onended = null;
      a.onerror = null;
      if (endCurrentPlayback === finish) endCurrentPlayback = null;
      playerBusy = false;
      resolve();
    };
    endCurrentPlayback = finish;
    a.onended = finish;
    a.onerror = finish;
    timer = setTimeout(finish, 8000);
  });
}

/**
 * 执行一条播报：目标录音 → 降级录音 →（仅新订单）合成 → 蜂鸣。
 * 新订单类可互相顶替；催单/超时/到店缺失时只蜂鸣，绝不错播成「新订单」。
 */
async function runVoiceJob(job: VoiceJob): Promise<VoiceOutcome> {
  const epoch = queueEpoch;
  const base = assetBase();
  const candidates: VoiceKey[] = [job.key, ...(NEW_ORDER_FALLBACKS[job.key] || [])];
  for (const k of candidates) {
    const r = await attemptPlay(`${base}/${VOICE_FILES[k]}`);
    if (epoch !== queueEpoch) return 'skipped'; // 被试听抢占：放弃这条降级链
    if (r === 'blocked') return 'blocked'; // 许可问题换文件无用：整条回队等手势
    if (r === 'playing') {
      await waitPlaybackEnd();
      return epoch === queueEpoch ? 'playing' : 'skipped';
    }
    // timeout / error：把失败原因留在播报记录里，方便定位是哪条文件/网络的问题
    logVoice(k, r, job.gesture);
  }
  if (epoch !== queueEpoch) return 'skipped';
  // 合成只用于新订单文案；发音人可能后装，播报前再读一次
  if (NEW_ORDER_KEYS.includes(job.key)) {
    if (zhVoiceStatus.value !== 'ok' || !zhVoice) applyZhVoice();
    if (zhVoice && await speakByTTS(job.count)) return epoch === queueEpoch ? 'synth' : 'skipped';
  }
  if (epoch !== queueEpoch) return 'skipped';
  beep();
  return 'beep';
}

/** 入队：自动播报 30 秒内同 key 只播一次；手动试听/测试旁路去重 */
function enqueueVoice(key: VoiceKey, count = 1, gesture = false): Promise<VoiceOutcome> {
  return new Promise((resolve) => {
    if (!voiceEnabled.value) {
      resolve('skipped');
      return;
    }
    if (!gesture) {
      const last = lastVoiceAt[key] || 0;
      if (Date.now() - last < VOICE_DEDUPE_MS) {
        resolve('skipped');
        return;
      }
      lastVoiceAt[key] = Date.now();
    }
    const job: VoiceJob = {
      key,
      count,
      gesture,
      // 新订单类优先于提示类：队列按优先级排序，而不是先来先播
      priority: NEW_ORDER_KEYS.includes(key) ? 0 : 1,
      hiddenAt: document.visibilityState === 'hidden' ? Date.now() : null,
      resolve,
    };
    voiceQueue.push(job);
    voiceQueue.sort((x, y) => x.priority - y.priority);
    void drainVoiceQueue();
  });
}

/** 串行消费队列：同一时刻只有一个音源，前一条 ended 才放下一条 */
async function drainVoiceQueue(): Promise<void> {
  if (queueDraining) return;
  queueDraining = true;
  try {
    while (voiceQueue.length) {
      // 试听/测试正在直接播放：队列让位，播完后再继续
      if (directPlaying) break;
      // 后台/锁屏：不丢弃，只记隐藏时间点，回前台按 TTL 处理
      if (document.visibilityState === 'hidden') {
        for (const j of voiceQueue) if (!j.hiddenAt) j.hiddenAt = Date.now();
        break;
      }
      const job = voiceQueue[0];
      // 后台超过有效期：丢弃并留痕，避免回前台播一堆过期订单
      if (job.hiddenAt) {
        const age = Date.now() - job.hiddenAt;
        if (age > BG_TTL_MS) {
          voiceQueue.shift();
          logVoice(job.key, 'dropped_background', job.gesture);
          job.resolve('dropped_background');
          continue;
        }
        job.hiddenAt = null; // 仍在 2 分钟内：补播一次
      }
      // 被拦截且还没等到手势：停在这里，等 onUserGesture 继续（消息保留在队里）
      if (blockedAwaitGesture) break;
      voiceQueue.shift();
      const result = await runVoiceJob(job);
      if (result !== 'skipped') logVoice(job.key, result, job.gesture);
      if (result === 'blocked') {
        // 不丢消息：放回队首，等下一次手势立刻补播
        voiceQueue.unshift(job);
        blockedAwaitGesture = true;
        playbackBlocked.value = true;
        job.resolve('blocked');
        break;
      }
      if (result !== 'skipped') playbackBlocked.value = false;
      job.resolve(result);
    }
  } finally {
    queueDraining = false;
  }
}

/** 丢弃队列里同 key 的待播任务：试听优先，避免同一条播两遍 */
function dropQueuedKey(key: VoiceKey) {
  for (let i = voiceQueue.length - 1; i >= 0; i--) {
    const j = voiceQueue[i];
    if (j.key === key) {
      voiceQueue.splice(i, 1);
      j.resolve('skipped');
    }
  }
}

/** 抢占：立即结束当前播放/在途尝试，让试听在同一手势栈里直接开播 */
function preemptForDirectPlay() {
  queueEpoch += 1;
  try {
    getPlayer().pause();
  } catch {
    // 未播放时 pause 无副作用
  }
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // 无合成环境无需处理
  }
  const end = endCurrentPlayback;
  endCurrentPlayback = null;
  playerBusy = false;
  if (end) end();
}

/**
 * 试听/测试：不排队，在点击手势内直接播放；播完后队列继续。
 * 目标文件缺失时仍按既有降级链（新订单可互换，提示类只蜂鸣）。
 */
async function playDirect(key: VoiceKey, count = 1): Promise<VoiceOutcome> {
  dropQueuedKey(key);
  preemptForDirectPlay();
  directPlaying = true;
  try {
    const r = await runVoiceJob({ key, count, gesture: true, priority: 0, hiddenAt: null, resolve: () => {} });
    if (r !== 'skipped') logVoice(key, r, true);
    if (r === 'blocked') playbackBlocked.value = true;
    return r;
  } finally {
    directPlaying = false;
    void drainVoiceQueue();
  }
}

/** 浏览器通知：仅在已授权时发送（授权本身需用户手势触发） */
function notifyNewOrders(codes: string[]) {
  try {
    const N = (window as any).Notification;
    if (!N || N.permission !== 'granted') return;
    new N(locale.t('campusMerchant.notifyTitle'), {
      body: locale.t('campusMerchant.notifyBody').replace('{codes}', codes.map((c) => '#' + c).join(' ')),
    });
  } catch {
    // 通知失败不影响看板
  }
}

/** 新单到达：一批只播一次（按新增数量选 1 / 2 / ≥3 的录音）+ 通知；不再因"未解锁"丢播 */
function alertNewOrders(pending: MerchantBoardOrder[], count: number) {
  if (!count) return;
  void enqueueVoice(newOrderKey(count), count, false);
  notifyNewOrders(pending.slice(0, count).map((o) => o.code));
}

/** 非新单的业务提示（催单 / 即将超时）：同队列，录音缺失时只蜂鸣，不顶替新订单文案 */
function alertVoice(key: VoiceKey) {
  void enqueueVoice(key, 1, false);
}

/** 把播报结果翻成一句人话（试听/测试用） */
function voiceResultText(r: VoiceOutcome): string {
  if (r === 'playing') return locale.t('campusMerchant.voiceTestAudio');
  if (r === 'synth') return locale.t('campusMerchant.voiceTestSynth');
  if (r === 'beep') return locale.t('campusMerchant.voiceTestBeep');
  if (r === 'blocked') return locale.t('campusMerchant.voiceTestBlocked');
  if (r === 'dropped_background') return locale.t('campusMerchant.voiceTestDropped');
  return locale.t('campusMerchant.voiceTestSkipped');
}

function enableVoiceByGesture() {
  if (voiceEnabled.value) return;
  voiceEnabled.value = true;
  try {
    uni.setStorageSync(VOICE_PREF_KEY, true);
  } catch {
    // 存储不可用不影响本次播放
  }
}

/** 实际出声自检：点击手势内直接播放，不排队、不复用保活元素 */
function testVoice() {
  enableVoiceByGesture();
  markGesture();
  // 直接播放，不排队：点击的同一调用栈里就 play()，安卓不会丢手势
  void playDirect('new-order-1', 1).then((r) => {
    uni.showToast({ title: voiceResultText(r), icon: 'none', duration: 3500 });
  });
}

/** 逐条试听：点哪条播哪条；缺失的条按规则降级（催单/超时/到店只蜂鸣，不会播成新订单） */
function auditionVoice(key: VoiceKey) {
  enableVoiceByGesture();
  markGesture();
  const name = voiceLabel(key);
  void playDirect(key, 1).then((r) => {
    uni.showToast({ title: `${name}：${voiceResultText(r)}`, icon: 'none', duration: 3500 });
  });
}

function beep() {
  try {
    const ctx = ensureAudioCtx();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.25);
      osc.start(ctx.currentTime + i * 0.25);
      osc.stop(ctx.currentTime + i * 0.25 + 0.15);
    }
  } catch {
    // 无 AudioContext 环境静默跳过
  }
}

async function refresh(initial = false) {
  try {
    const b = await campusMerchantBoard();
    const pendingCount = b.pending.length;
    if (!initial && pendingCount > lastPendingCount.value) {
      alertNewOrders(b.pending, pendingCount - lastPendingCount.value);
    }
    lastPendingCount.value = pendingCount;
    // 催单：待处理数增加即提示一次；同一批不按单重复播
    if (!initial && b.urgedCount > lastUrgedCount.value) alertVoice('urge');
    lastUrgedCount.value = b.urgedCount;
    // 即将超时：出餐超时订单数增加即提示一次（阈值由后端 overdueOrders 口径决定，前端不新增规则）
    if (!initial && b.overdueOrders > lastOverdueCount.value) alertVoice('timeout-warn');
    lastOverdueCount.value = b.overdueOrders;
    // 到店（自提/交接）：工作台看板暂无「顾客已到店」信号，arrived.mp3 已备好并可在试听条播放，
    // 待后端提供到店字段后再接入，避免凭猜测误播。
    board.value = b;
    // §117：备餐面板开着时统计面板期间新增单（关面板不累加）
    trackPrepNewOrders(b);
    // 勾选集合随看板收敛：已流转/已取消的单自动移出批量选择，避免对过期单重复操作
    const alive = new Set(listOf(tab.value).map(o => o.id));
    picked.value = picked.value.filter(id => alive.has(id));
    maybeClosingReminder(b.nextTransition);
    // 本地通道才探 C-Lodop（云打印由服务端直连，无需浏览器插件）
    if (isLocal.value && lodopReady.value === 'probing') void probePrinter();
    void autoPrint(b);
  } catch (err: any) {
    if (initial) {
      uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.loadFailed')), icon: 'none' });
    }
  } finally {
    if (initial) loading.value = false;
  }
}

/** 经营设置：营业时间 / 店铺公告 / 经营数据（CampusMerchant 自助） */
function goSettings() {
  uni.navigateTo({ url: '/pages/campus/store-settings' });
}

/** KDS 出餐屏（P1-4）：后厨大屏 */
function goKitchen() {
  uni.navigateTo({ url: '/pages/campus/kitchen' });
}

/** 今日已完成对账（§75）：明细 + 区间汇总 + 一键复制 */
function goCompleted() {
  uni.navigateTo({ url: '/pages/campus/completed-orders' });
}

/** 退款记录台账（§77）：区间退款明细 + 汇总 */
function goRefundRecords() {
  uni.navigateTo({ url: '/pages/campus/refund-records' });
}

/** 营业日报（§80）：单日 KPI + 时段分布 + 商品 Top5 + 对比昨日/近 7 日均值 */
function goDailyReport() {
  uni.navigateTo({ url: '/pages/campus/daily-report' });
}

/** 售后申请（§81）：顾客提交的退款申请，商家同意/驳回 */
function goAfterSales() {
  uni.navigateTo({ url: '/pages/campus/merchant-after-sales' });
}

/** 已送达可退款（§77）：今日完成订单中仍有可退余额的（最多展示 5 条，详情去对账页） */
const recentDone = ref<MerchantCompletedOrder[]>([]);
const refundableDone = computed(() => recentDone.value.filter(o => o.refundable > 0).slice(0, 5));
const refundOpen = ref(false);
const refundTarget = ref<MerchantCompletedOrder | null>(null);

/** 加载今日已完成订单（只用于工作台退款入口，不参与 10s 看板轮询） */
async function loadRecentDone(): Promise<void> {
  try {
    const res = await campusMerchantCompletedOrders({ take: 20 });
    recentDone.value = res.items;
  } catch {
    // 退款入口加载失败不影响工作台主流程（可进入对账页操作）
  }
}

function openRefund(o: MerchantCompletedOrder): void {
  refundTarget.value = o;
  refundOpen.value = true;
}

/** 退款成功：关闭面板并刷新可退款列表（看板单量/金额由轮询同步） */
async function onRefundDone(): Promise<void> {
  refundOpen.value = false;
  await loadRecentDone();
}

/** 备餐汇总（§79）：今日商品份数聚合，打开面板时才拉取（不参与 10s 看板轮询） */
const prepOpen = ref(false);
const prepBusy = ref(false);
const prepItems = ref<CampusPrepItem[]>([]);
/**
 * 面板期间新增单（§117）：打开面板时给「待接单 + 备餐中」打底，
 * board 每 10s 刷新时把新出现的订单计入提示条；同一单 pending→cooking 流转不重复计。
 */
const prepNewCount = ref(0);
let prepSeenIds = new Set<string>();

/**
 * 备餐汇总自动刷新（§85）：面板打开时 10s 轮询；连续 3 次份数无变化降到 30s，
 * 一有变化立刻回到 10s；关闭面板 / 页面切后台即停，避免空转。
 */
const PREP_FAST_MS = 10_000;
const PREP_SLOW_MS = 30_000;
const PREP_SILENT_LIMIT = 3;
let prepTimer: ReturnType<typeof setTimeout> | null = null;
let prepTickTimer: ReturnType<typeof setInterval> | null = null;
let prepSilent = 0;
let prepInFlight = false;
/** 最近一次成功拉到数据的时间（ms），驱动「刚刚更新 / n 秒前」文案 */
const prepSyncAt = ref(0);
const prepTick = ref(0);

const prepSyncText = computed(() => {
  void prepTick.value;
  if (!prepSyncAt.value) return '';
  const sec = Math.max(0, Math.floor((Date.now() - prepSyncAt.value) / 1000));
  if (sec < 5) return locale.t('campusMerchant.prepJustNow');
  if (sec < 60) return locale.t('campusMerchant.prepAgoSec').replace('{n}', String(sec));
  return locale.t('campusMerchant.prepAgoMin').replace('{n}', String(Math.floor(sec / 60)));
});

/** 份数指纹：只比对份数/加料数量，避免整表 JSON 比较的开销 */
function prepSignature(): string {
  return prepItems.value.map(it => `${it.name}|${it.todoQty}|${it.doneQty}|${it.addons.length}`).join(';');
}

function schedulePrep(delay: number): void {
  if (prepTimer) clearTimeout(prepTimer);
  prepTimer = setTimeout(() => {
    prepTimer = null;
    if (!prepOpen.value) return;
    // 页面切到后台（H5 标签页隐藏）暂停一轮，回来立刻拉
    if (typeof document !== 'undefined' && document.hidden) {
      schedulePrep(PREP_FAST_MS);
      return;
    }
    void pollPrep();
  }, delay);
}

/** 轮询一轮：上一次未返回不发下一次；失败静默（不打扰商家，等手动刷新或下一轮） */
async function pollPrep(): Promise<void> {
  if (prepInFlight) {
    schedulePrep(PREP_FAST_MS);
    return;
  }
  prepInFlight = true;
  const before = prepSignature();
  try {
    prepItems.value = await campusMerchantPrepSummary();
    prepSyncAt.value = Date.now();
    prepSilent = prepSignature() === before ? prepSilent + 1 : 0;
  } catch {
    prepSilent += 1;
  } finally {
    prepInFlight = false;
    schedulePrep(prepSilent >= PREP_SILENT_LIMIT ? PREP_SLOW_MS : PREP_FAST_MS);
  }
}

function startPrepLive(): void {
  prepSilent = 0;
  prepSyncAt.value = Date.now();
  if (prepTickTimer) clearInterval(prepTickTimer);
  // 1s 心跳只更新相对时间文案，不发请求
  prepTickTimer = setInterval(() => { prepTick.value += 1; }, 1000);
  schedulePrep(PREP_FAST_MS);
}

function stopPrepLive(): void {
  if (prepTimer) { clearTimeout(prepTimer); prepTimer = null; }
  if (prepTickTimer) { clearInterval(prepTickTimer); prepTickTimer = null; }
}

async function loadPrep(): Promise<void> {
  prepBusy.value = true;
  try {
    prepItems.value = await campusMerchantPrepSummary();
    prepSyncAt.value = Date.now();
    prepSilent = 0;
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    prepBusy.value = false;
    // 手动刷新后重置节流，并重启一轮 10s 计时
    if (prepOpen.value) schedulePrep(PREP_FAST_MS);
  }
}

watch(prepOpen, (open) => {
  if (open) startPrepLive();
  else stopPrepLive();
});

function openPrep(): void {
  // §117：给当前看板打底，之后的 board 刷新只把「新出现」的单计入提示条
  prepNewCount.value = 0;
  prepSeenIds = new Set([...board.value.pending, ...board.value.cooking].map(o => o.id));
  prepOpen.value = true;
  void loadPrep();
}

/** §117：board 刷新后统计面板期间新增单（仅面板可见时累加） */
function trackPrepNewOrders(b: CampusMerchantBoard): void {
  if (!prepOpen.value) return;
  const fresh = [...b.pending, ...b.cooking].filter(o => !prepSeenIds.has(o.id));
  if (!fresh.length) return;
  for (const o of fresh) prepSeenIds.add(o.id);
  prepNewCount.value += fresh.length;
}

/** §121 提示条可点直达：关面板 → 切「待接单」→ 立即刷新看板（不等 10s 轮询），新单当场可接 */
function jumpToPendingFromPrep(): void {
  prepOpen.value = false;
  tab.value = 'pending';
  void refresh();
}

/** 加料/口味份数文案：加辣 ×3 · 多花生 ×1 */
function addonText(it: CampusPrepItem): string {
  return it.addons.map(a => `${a.name} ×${a.quantity}`).join(' · ');
}

/** 复制备货清单：一行一商品，含待做份数与今日已出参考（便于估算续做量） */
function copyPrep(): void {
  const head = locale.t('campusMerchant.prepCopyTitle');
  const lines = prepItems.value.map(it =>
    `${it.name} ×${it.todoQty}` + (it.doneQty > 0 ? `（已出 ${it.doneQty}）` : ''));
  uni.setClipboardData({
    data: [head, ...lines].join('\n'),
    success: () => uni.showToast({ title: locale.t('campusMerchant.prepCopied'), icon: 'none' }),
  });
}

async function toggleOpen() {
  const next = !board.value.paused;
  try {
    await campusMerchantSetPaused(next);
    board.value.paused = next;
    uni.showToast({ title: next ? locale.t('campusMerchant.paused') : locale.t('campusMerchant.resumed'), icon: 'none' });
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  }
}

async function accept(o: MerchantBoardOrder) {
  actingId.value = o.id;
  try {
    await campusMerchantAcceptOrder(o.id);
    // onAccepted 模式：本地通道接单即打小票（云通道由后端接单即出票，无需前端再打）
    if (isLocal.value && board.value.printMode === 'onAccepted') enqueuePrint(o, true);
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

async function cookingDone(o: MerchantBoardOrder) {
  actingId.value = o.id;
  try {
    await campusMerchantCookingDone(o.id);
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

/** 批量接单/出餐（§73）：二次确认 → 后端逐单执行（失败单跳过）→ 汇总提示 + 刷新 */
async function runBatch(kind: 'accept' | 'cook') {
  const ids = [...picked.value];
  if (!ids.length || batchBusy.value) return;
  const isAccept = kind === 'accept';
  const action = locale.t(isAccept ? 'campusMerchant.batchAcceptAction' : 'campusMerchant.batchCookingAction');
  uni.showModal({
    title: locale.t(isAccept ? 'campusMerchant.batchAcceptConfirmTitle' : 'campusMerchant.batchCookingConfirmTitle'),
    content: locale.t('campusMerchant.batchConfirmBody')
      .replace('{n}', String(ids.length))
      .replace('{action}', action),
    confirmText: locale.t(isAccept ? 'campusMerchant.batchAccept' : 'campusMerchant.batchCookingDone'),
    success: async (r: any) => {
      if (!r.confirm) return;
      batchBusy.value = true;
      const targets = listOf(tab.value).filter(o => ids.includes(o.id));
      try {
        const res = isAccept
          ? await campusMerchantBatchAcceptOrders(ids)
          : await campusMerchantBatchCookingDoneOrders(ids);
        const failIds = new Set((res.failed ?? []).map(f => String(f.orderId)));
        picked.value = [];
        // onAccepted 模式：本地通道逐张出票（云通道由后端接单即出票，无需前端再打）
        if (isLocal.value && isAccept && board.value.printMode === 'onAccepted') {
          for (const o of targets) if (!failIds.has(o.id)) enqueuePrint(o);
        }
        await refresh();
        if (res.failed?.length) {
          uni.showToast({
            title: locale.t('campusMerchant.batchPartial')
              .replace('{ok}', String(res.ok))
              .replace('{n}', String(res.failed.length))
              .replace('{msg}', res.failed[0].message),
            icon: 'none',
          });
        } else {
          uni.showToast({ title: locale.t('campusMerchant.batchDone').replace('{n}', String(res.ok)), icon: 'success' });
        }
      } catch (err: any) {
        uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
      } finally {
        batchBusy.value = false;
      }
    },
  });
}

/** 拒单/缺货：原因选择 → 二次确认 → 全额退款并取消（接单前/备餐中均可用） */
const REJECT_REASONS = [
  'campusMerchant.rejectReasonSoldOut',
  'campusMerchant.rejectReasonClosed',
  'campusMerchant.rejectReasonOutOfRange',
  'campusMerchant.rejectReasonOther',
];
/** 商户无法自送：转邻达帮（自营）第一段，出餐完成后才放单到自营池 */
function requestOwned(o: MerchantBoardOrder) {
  uni.showModal({
    title: locale.t('campusMerchant.requestOwnedTitle'),
    content: locale.t('campusMerchant.requestOwnedBody').replace('{code}', o.code),
    confirmText: locale.t('campusMerchant.requestOwned'),
    success: async (r: any) => {
      if (!r.confirm) return;
      actingId.value = o.id;
      try {
        await campusMerchantRequestOwned(o.id);
        uni.showToast({ title: locale.t('campusMerchant.requestOwnedDone'), icon: 'none' });
        await refresh();
      } catch (err: any) {
        uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
      } finally {
        actingId.value = '';
      }
    },
  });
}

function reject(o: MerchantBoardOrder) {
  const reasons = REJECT_REASONS.map(k => locale.t(k));
  uni.showActionSheet({
    itemList: reasons,
    success: (res: any) => {
      const reason = reasons[res.tapIndex] ?? reasons[reasons.length - 1];
      uni.showModal({
        title: locale.t('campusMerchant.rejectTitle'),
        content: locale.t('campusMerchant.rejectBody').replace('{code}', o.code),
        confirmText: locale.t('campusMerchant.rejectConfirm'),
        success: async (r: any) => {
          if (!r.confirm) return;
          actingId.value = o.id;
          try {
            await campusMerchantRejectOrder(o.id, reason);
            uni.showToast({ title: locale.t('campusMerchant.rejectDone'), icon: 'none' });
            await refresh();
          } catch (err: any) {
            uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
          } finally {
            actingId.value = '';
          }
        },
      });
    },
  });
}

function providerLabel(provider: string | null): string {
  if (provider === 'dada') return locale.t('campusMerchant.providerDada');
  if (provider === 'meituan') return locale.t('campusMerchant.providerMeituan');
  return '';
}

async function pushExternal(o: MerchantBoardOrder, provider: 'dada' | 'meituan') {
  actingId.value = o.id;
  try {
    await campusMerchantDispatchExternal(o.id, provider);
    uni.showToast({ title: locale.t('campusMerchant.pushOk'), icon: 'success' });
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

async function cancelExternal(o: MerchantBoardOrder) {
  actingId.value = o.id;
  try {
    await campusMerchantCancelExternal(o.id);
    uni.showToast({ title: locale.t('campusMerchant.cancelOk'), icon: 'none' });
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

async function acceptOwned(o: MerchantBoardOrder) {
  actingId.value = o.id;
  try {
    await campusMerchantAcceptOwned(o.id);
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

async function pickupOwned(o: MerchantBoardOrder) {
  actingId.value = o.id;
  try {
    await campusMerchantPickupOwned(o.id);
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    actingId.value = '';
  }
}

// —— 交接取证（R1/R3）：送达交接点/直送学生前必须上传现场照片 ——
const evidenceOpen = ref(false);
const evidenceOrder = ref<MerchantBoardOrder | null>(null);
const evidenceKind = ref<'merchant' | 'owned'>('merchant');
const evidencePhotos = ref<string[]>([]);
const evidenceUploading = ref(false);
const evidenceSubmitting = ref(false);

function openEvidence(o: MerchantBoardOrder, kind: 'merchant' | 'owned') {
  evidenceOrder.value = o;
  evidenceKind.value = kind;
  evidencePhotos.value = [];
  evidenceOpen.value = true;
}

function closeEvidence() {
  if (evidenceSubmitting.value || evidenceUploading.value) return;
  evidenceOpen.value = false;
  evidenceOrder.value = null;
  evidencePhotos.value = [];
}

/** 选图结果转 File：H5 下 uni.chooseImage 可能只给 blob 路径，需 fetch 一次 */
async function toEvidenceFile(tf: any): Promise<{ file: File; name: string }> {
  const raw: File | undefined = tf?.file || tf?.originalFile;
  if (raw) return { file: raw, name: raw.name || `handover-${Date.now()}.jpg` };
  const res = await fetch(String(tf?.path || ''));
  const blob = await res.blob();
  const ext = (blob.type.split('/')[1] || 'jpg').replace('+', '');
  return { file: new File([blob], `handover-${Date.now()}.${ext}`, { type: blob.type || 'image/jpeg' }), name: `handover-${Date.now()}.${ext}` };
}

/** 拍照/选图 → 素材库，最多 6 张 */
async function pickEvidence() {
  if (evidenceUploading.value) return;
  const remain = 6 - evidencePhotos.value.length;
  if (remain <= 0) return;
  evidenceUploading.value = true;
  try {
    const files: any[] = await new Promise((resolve, reject) =>
      uni.chooseImage({ count: remain, success: (r: any) => resolve(r.tempFiles || []), fail: reject }),
    );
    for (const tf of files.slice(0, remain)) {
      const { file, name } = await toEvidenceFile(tf);
      const asset = await uploadAsset(file, name);
      if (asset?.source && !evidencePhotos.value.includes(asset.source)) evidencePhotos.value.push(asset.source);
    }
  } catch (err: any) {
    uni.showToast({ title: err?.message || locale.t('campusMerchant.handoverEvidenceFail'), icon: 'none' });
  } finally {
    evidenceUploading.value = false;
  }
}

function removeEvidence(index: number) {
  evidencePhotos.value.splice(index, 1);
}

function previewEvidence(url: string) {
  uni.previewImage({ urls: evidencePhotos.value, current: url });
}

/** 确认送达：照片必填；成功才关闭面板并刷新工作台 */
async function confirmEvidence() {
  const o = evidenceOrder.value;
  if (!o || evidenceSubmitting.value) return;
  if (!evidencePhotos.value.length) {
    uni.showToast({ title: locale.t('campusMerchant.handoverEvidenceRequired'), icon: 'none' });
    return;
  }
  evidenceSubmitting.value = true;
  actingId.value = o.id;
  try {
    if (evidenceKind.value === 'owned') {
      await campusMerchantMarkOwnedArrived(o.id, evidencePhotos.value);
    } else {
      await campusMerchantMarkHandoverArrived(o.id, evidencePhotos.value);
    }
    evidenceOpen.value = false;
    evidenceOrder.value = null;
    evidencePhotos.value = [];
    await refresh();
  } catch (err: any) {
    uni.showToast({ title: graphQlErrorMsg(err, locale.t('campusMerchant.opFailed')), icon: 'none' });
  } finally {
    evidenceSubmitting.value = false;
    actingId.value = '';
  }
}

onMounted(() => {
  refresh(true);
  void loadRecentDone();
  timer = setInterval(() => refresh(), 10_000);
  // 断连后每分钟自动重探（商家开电脑/启动 C-Lodop 服务即恢复；云通道不探）
  reconnectTimer = setInterval(() => {
    if (isLocal.value && lodopReady.value === 'fail') void probePrinter();
  }, 60_000);
  // H5 自动播放/通知授权均需用户手势：常驻监听，既刷新播放许可也补播被拦队列
  if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', onUserGesture);
    window.addEventListener('touchend', onUserGesture);
    // 工作台可见时申请屏幕常亮（后台/锁屏场景减少被系统挂起）；失败静默
    void acquireWakeLock();
  }
  // 中文发音人：页面加载即检测（getVoices 首次常为空，内部等 voiceschanged）
  initZhVoice();
  // 预录提示音可用性：HEAD 探测，决定状态行文案
  void checkPrerecorded();
  // 回到前台重查发音人与播放许可（安卓切后台后常被回收/静音）
  if (typeof window !== 'undefined') document.addEventListener('visibilitychange', onPageVisible);
});
onUnmounted(() => {
  if (timer) clearInterval(timer);
  timer = null;
  if (reconnectTimer) clearInterval(reconnectTimer);
  reconnectTimer = null;
  // 备餐面板轮询随页面卸载一起停（§85）
  stopPrepLive();
  if (typeof window !== 'undefined') {
    window.removeEventListener('pointerdown', onUserGesture);
    window.removeEventListener('touchend', onUserGesture);
    document.removeEventListener('visibilitychange', onPageVisible);
  }
  releaseWakeLock();
  try {
    keepAliveEl?.pause();
  } catch {
    // 忽略
  }
  keepAliveEl = null;
  if (zhVoiceListenTimer) clearTimeout(zhVoiceListenTimer);
  if (zhVoiceRetryTimer) clearTimeout(zhVoiceRetryTimer);
  zhVoiceListenTimer = null;
  zhVoiceRetryTimer = null;
});
</script>

<style lang="scss" scoped>
.page { min-height: 100vh; background: $wa-bg; padding: 32rpx;
  .hint { text-align: center; color: $wa-muted; font-size: 28rpx; padding: 80rpx 0; }
  .topbar { display: flex; align-items: center; gap: 24rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 28rpx 32rpx; margin-bottom: 24rpx;
    .stat { flex: 1; display: flex; flex-direction: column; gap: 6rpx;
      .stat-num { font-size: 40rpx; color: $wa-ink; font-weight: 700; }
      .stat-lbl { font-size: 22rpx; color: $wa-muted; }
    }
    .switch { padding: 16rpx 36rpx; border-radius: 999rpx; background: $wa-rule;
      .switch-lbl { font-size: 26rpx; color: $wa-muted; font-weight: 600; }
      &.on { background: $wa-accent; .switch-lbl { color: #fff; } }
    }
  }
  .entrybar { display: flex; align-items: center; background: $wa-card; border-radius: $wa-radius;
    padding: 20rpx 28rpx; margin-bottom: 20rpx;
    .e-lbl { flex: 1; font-size: 26rpx; color: $wa-ink; font-weight: 600; }
    // 入口角标（§83）：待处理数量，红底白字
    .e-badge { min-width: 32rpx; padding: 0 10rpx; height: 32rpx; line-height: 32rpx; text-align: center;
      border-radius: 999rpx; background: #d4380d; color: #fff; font-size: 20rpx; font-weight: 700;
      margin-right: 10rpx; }
    .e-chev { font-size: 32rpx; color: $wa-muted; }
  }
  // 今日待办条（§83）：一行 chip，数量 0 的项不渲染
  .todobar { display: flex; align-items: center; gap: 14rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 16rpx 24rpx; margin-bottom: 20rpx;
    .t-lbl { font-size: 22rpx; color: $wa-muted; font-weight: 600; }
    .t-chips { flex: 1; display: flex; flex-wrap: wrap; gap: 10rpx; }
    .t-chip { font-size: 22rpx; color: $wa-accent; background: #fff3e8;
      border-radius: 999rpx; padding: 8rpx 18rpx; font-weight: 600;
      &.warn { color: #d4380d; background: #ffece8; } }
  }
  // 备餐汇总面板（§79）：底部弹出，列表滚动，商品份数 + 加料份数
  .prep-mask { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.45);
    z-index: 900; display: flex; align-items: flex-end;
    .prep-sheet { width: 100%; max-height: 76vh; background: $wa-card; border-radius: 28rpx 28rpx 0 0;
      padding: 28rpx 28rpx calc(28rpx + env(safe-area-inset-bottom)); display: flex; flex-direction: column;
      .ps-head { display: flex; align-items: center; margin-bottom: 12rpx;
        .ps-title { flex: 1; font-size: 30rpx; color: $wa-ink; font-weight: 700; }
        .ps-close { font-size: 32rpx; color: $wa-muted; padding: 0 8rpx; }
      }
      .ps-hint { font-size: 22rpx; color: $wa-muted; line-height: 1.6; margin-bottom: 16rpx; }
      .ps-sync { display: block; font-size: 21rpx; color: $wa-accent; margin-bottom: 14rpx; }
      /* §117 面板期间新增单：橙底胶囊，比「自动刷新」更醒目但不抢列表视线；§121 起可点直达「待接单」 */
      .ps-new { display: inline-block; align-self: flex-start; font-size: 21rpx; color: #fff;
        background: $wa-accent; border-radius: 999rpx; padding: 6rpx 18rpx; margin-bottom: 14rpx; cursor: pointer;
        &:active { opacity: .85; } }
      .ps-empty { font-size: 24rpx; color: $wa-muted; text-align: center; padding: 48rpx 0; }
      .ps-list { flex: 1; min-height: 200rpx; max-height: 50vh;
        .ps-row { display: flex; align-items: center; gap: 16rpx; padding: 18rpx 0;
          border-bottom: 1px solid $wa-rule;
          .ps-main { flex: 1; display: flex; flex-direction: column; gap: 6rpx;
            .ps-name { font-size: 26rpx; color: $wa-ink; font-weight: 600; }
            .ps-addons { font-size: 21rpx; color: $wa-muted; }
            .pj-err { font-size: 20rpx; color: #cf1322; line-height: 1.5; }
          }
          .ps-qty { display: flex; flex-direction: column; align-items: flex-end; gap: 4rpx;
            .ps-todo { font-size: 30rpx; color: $wa-ink; font-weight: 700; }
            .ps-done { font-size: 20rpx; color: $wa-muted; }
            // 云打印任务排障（§87）：状态标签 + 失败原因 + 单条重打
            .pj-tag { font-size: 20rpx; padding: 2rpx 12rpx; border-radius: 999rpx; background: $wa-rule; color: $wa-muted;
              &.ok { background: #f6ffed; color: #389e0d; }
              &.failed { background: #fff1f0; color: #cf1322; }
            }
            .pj-retry { margin-top: 8rpx; font-size: 22rpx; padding: 4rpx 18rpx; border-radius: 999rpx;
              background: $wa-rule; color: $wa-ink; line-height: 1.4; }
          }
        }
      }
      .ps-foot { display: flex; gap: 16rpx; margin-top: 20rpx;
        .ps-btn { flex: 1; font-size: 26rpx; border-radius: 999rpx; background: $wa-accent; color: #fff;
          &[disabled] { opacity: 0.5; }
          &.ghost { background: $wa-rule; color: $wa-ink; }
        }
      }
    }
  }
  .clockbar { background: #fff7e6; border: 1.5px solid #fa8c16; border-radius: $wa-radius;
    padding: 14rpx 24rpx; margin-bottom: 20rpx;
    text { font-size: 24rpx; color: #ad4e00; font-weight: 600; }
    &.warn { background: #fff1e6; border-color: #d4380d; text { color: #d4380d; } }
  }
  .closedbar { display: flex; align-items: center; gap: 12rpx; background: #fff1f0;
    border: 1.5px solid #ff4d4f; border-radius: $wa-radius; padding: 18rpx 24rpx; margin-bottom: 20rpx;
    .c-lbl { flex: 1; font-size: 25rpx; color: #cf1322; font-weight: 700; line-height: 1.5; }
    .c-chev { font-size: 32rpx; color: #cf1322; font-weight: 700; }
  }
  // 顾客催单提醒（§78）：蓝色区分于休业红条，点击直达有催单的栏
  .urgebar { display: flex; align-items: center; gap: 12rpx; background: #e6f4ff;
    border: 1.5px solid #1677ff; border-radius: $wa-radius; padding: 18rpx 24rpx; margin-bottom: 20rpx;
    .u-lbl { flex: 1; font-size: 25rpx; color: #0958d9; font-weight: 700; line-height: 1.5; }
    .c-chev { font-size: 32rpx; color: #0958d9; font-weight: 700; }
  }
  .voicebar { display: flex; align-items: center; gap: 16rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 14rpx 24rpx; margin-bottom: 20rpx;
    .v-lbl { flex: 1; font-size: 24rpx; color: $wa-muted; }
    .v-test { font-size: 22rpx; color: $wa-accent; border: 1.5px solid $wa-accent;
      border-radius: 999rpx; padding: 8rpx 20rpx; }
    .v-switch { padding: 10rpx 28rpx; border-radius: 999rpx; background: $wa-rule;
      .v-switch-lbl { font-size: 22rpx; color: $wa-muted; font-weight: 600; }
      &.on { background: $wa-accent; .v-switch-lbl { color: #fff; } } }
  }
  // 播报可用性状态（以能否真出声为准：提示音就绪 / 仅发音人 / 都没有）
  .voice-status { display: flex; align-items: center; font-size: 22rpx; color: $wa-muted;
    padding: 0 8rpx; margin: -12rpx 0 16rpx;
    &.ok { color: #389e0d; }
    &.warn { color: #c47b00; }
    &.bad { color: #d4380d; font-weight: 600; }
  }
  .voice-hint { font-size: 22rpx; line-height: 1.5; color: #c47b00; background: #fff7e6;
    border: 1.5px solid #ffe1a8; border-radius: $wa-radius; padding: 14rpx 20rpx; margin-bottom: 20rpx; }
  // 逐条试听：灰底表示该录音当前不可用（缺失/加载失败），不是禁用不可点
  .voice-audition { margin-bottom: 20rpx;
    .va-title { font-size: 22rpx; color: $wa-muted; margin-right: 12rpx; }
    .va-chips { display: flex; flex-wrap: wrap; gap: 12rpx; margin-top: 10rpx; }
    .va-chip { font-size: 22rpx; padding: 8rpx 16rpx; border-radius: 999rpx;
      background: #f0f5ff; color: $wa-accent; border: 1.5px solid #d6e4ff;
      &.off { background: #f5f5f5; color: #999; border-color: #e8e8e8; }
    }
  }
  .voice-unlock { font-size: 24rpx; color: #fff; background: $wa-accent; text-align: center;
    border-radius: $wa-radius; padding: 16rpx 24rpx; margin-bottom: 20rpx; font-weight: 600; }
  /* 播报记录：默认折叠在语音条下，20 条以内可滚动，可一键复制 */
  .voice-log { background: $wa-card; border: 1.5px solid $wa-rule; border-radius: $wa-radius;
    padding: 16rpx 20rpx; margin-bottom: 20rpx;
    .vl-head { display: flex; align-items: center; justify-content: space-between; }
    .vl-title { font-size: 22rpx; color: $wa-muted; font-weight: 600; }
    .vl-copy { font-size: 22rpx; color: $wa-accent; padding: 4rpx 12rpx; }
    .vl-empty { font-size: 22rpx; color: $wa-muted; padding-top: 10rpx; }
    .vl-list { max-height: 260rpx; margin-top: 10rpx; }
    .vl-row { display: flex; align-items: center; gap: 12rpx; font-size: 20rpx;
      padding: 6rpx 0; border-bottom: 1px dashed $wa-rule; color: $wa-ink;
      &:last-child { border-bottom: 0; }
      .vl-time { color: $wa-muted; width: 120rpx; flex: none; }
      .vl-key { width: 160rpx; flex: none; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
      .vl-res { flex: 1; font-weight: 600; }
      .vl-gesture { color: $wa-muted; flex: none; }
      &.r-playing .vl-res { color: #389e0d; }
      &.r-blocked .vl-res { color: #d4380d; }
      &.r-timeout .vl-res, &.r-error .vl-res { color: #c47b00; }
      &.r-dropped_background .vl-res { color: #999; }
      &.r-beep .vl-res, &.r-synth .vl-res { color: $wa-accent; }
    }
  }
  .notice { font-size: 24rpx; color: #c47b00; background: #fff7e6; border: 1.5px solid #ffe1a8;
    border-radius: $wa-radius; padding: 16rpx 24rpx; margin-bottom: 24rpx; }
  .printbar { display: flex; align-items: center; gap: 16rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 16rpx 24rpx; margin-bottom: 24rpx; border: 1.5px solid transparent;
    .p-status { flex: 1; display: flex; align-items: center; gap: 10rpx; flex-wrap: wrap; }
    .p-dot { width: 14rpx; height: 14rpx; border-radius: 999rpx; background: $wa-accent; flex: none;
      &.wait { background: $wa-muted; } &.bad { background: #ff4d4f; } }
    .p-mode { font-size: 24rpx; color: $wa-accent; font-weight: 600; }
    .p-warn { font-size: 22rpx; color: #c47b00; }
    .p-ops { display: flex; gap: 12rpx; flex: none;
      .p-btn { font-size: 22rpx; line-height: 1; padding: 12rpx 20rpx; border-radius: 999rpx;
        background: $wa-accent; color: #fff; border: none;
        &.ghost { background: transparent; color: $wa-muted; border: 1.5px solid $wa-rule; }
        &[disabled] { opacity: .45; } }
    }
    &.bad { border-color: #ffb4b0; background: #fff5f4;
      .p-mode { color: #d4380d; } }
  }
  .refund-box { background: $wa-card; border-radius: $wa-radius; padding: 20rpx 24rpx; margin-bottom: 24rpx;
    .rb-head { display: flex; align-items: center; gap: 16rpx; margin-bottom: 12rpx;
      .rb-title { flex: 1; font-size: 24rpx; color: $wa-ink; font-weight: 600; }
      .rb-more { font-size: 22rpx; color: $wa-accent; }
    }
    .rb-row { display: flex; align-items: center; gap: 16rpx; padding: 12rpx 0;
      border-top: 1.5px solid $wa-rule;
      .rb-main { flex: 1; display: flex; flex-direction: column; gap: 4rpx;
        .rb-code { font-size: 26rpx; color: $wa-ink; font-weight: 600; }
        .rb-place { font-size: 22rpx; color: $wa-muted; }
      }
      .rb-btn { margin: 0; flex: none; height: 56rpx; line-height: 56rpx; padding: 0 24rpx;
        background: #fff1f0; color: #d4380d; font-size: 22rpx; border-radius: 999rpx; border: none;
      }
    }
  }
  .tabs { display: flex; flex-wrap: wrap; gap: 12rpx; margin-bottom: 24rpx;
    .tab { flex: 1 1 30%; min-width: 200rpx; display: flex; align-items: center; justify-content: center; gap: 8rpx;
      background: $wa-card; border-radius: $wa-radius; padding: 18rpx 0; font-size: 26rpx;
      color: $wa-muted; border: 1.5px solid transparent;
      &.on { color: $wa-accent; border-color: $wa-accent; font-weight: 600; }
      .badge { min-width: 36rpx; height: 36rpx; border-radius: 999rpx; background: #ff4d4f;
        color: #fff; font-size: 20rpx; display: flex; align-items: center; justify-content: center;
        padding: 0 8rpx; box-sizing: border-box; }
      // 已选角标（§73）：当前栏勾选数，replace 掉数量红点避免两个角标并排
      .pick-badge { min-width: 36rpx; height: 36rpx; border-radius: 999rpx; background: $wa-accent;
        color: #fff; font-size: 20rpx; display: flex; align-items: center; justify-content: center;
        padding: 0 8rpx; box-sizing: border-box; }
    }
  }
  // 批量操作条（§73）：全选 / 已选 N 单 / 批量接单·批量出餐
  .batchbar { display: flex; align-items: center; gap: 16rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 16rpx 24rpx; margin-bottom: 20rpx;
    .b-all { display: flex; align-items: center; gap: 10rpx;
      .b-box { width: 34rpx; height: 34rpx; border-radius: 8rpx; border: 1.5px solid $wa-rule;
        color: #fff; font-size: 22rpx; line-height: 1; display: flex; align-items: center;
        justify-content: center;
        &.on { background: $wa-accent; border-color: $wa-accent; } }
      .b-lbl { font-size: 24rpx; color: $wa-muted; }
    }
    .b-count { flex: 1; font-size: 24rpx; color: $wa-ink; font-weight: 600; }
    .b-act { background: $wa-accent; color: #fff; font-size: 24rpx; border-radius: 999rpx;
      padding: 0 28rpx; line-height: 56rpx; &[disabled] { opacity: .45; } }
  }
  // 订单检索/筛选/分组（§74）
  .searchbar { display: flex; align-items: center; gap: 12rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 8rpx 20rpx; margin-bottom: 16rpx;
    .s-input { flex: 1; height: 68rpx; font-size: 26rpx; color: $wa-ink; }
    .s-clear { font-size: 26rpx; color: $wa-muted; padding: 0 8rpx; }
  }
  .filters { display: flex; flex-wrap: wrap; align-items: center; gap: 12rpx; margin-bottom: 16rpx;
    .f-chip { padding: 8rpx 22rpx; border-radius: 999rpx; background: $wa-card;
      border: 1.5px solid transparent;
      text { font-size: 24rpx; color: $wa-muted; }
      &.on { border-color: $wa-accent; text { color: $wa-accent; font-weight: 600; } }
    }
    .f-group { margin-left: auto; display: flex; align-items: center; gap: 10rpx;
      padding: 8rpx 20rpx; border-radius: 999rpx; background: $wa-card;
      .g-box { width: 30rpx; height: 30rpx; border-radius: 8rpx; border: 1.5px solid $wa-rule;
        color: #fff; font-size: 20rpx; line-height: 1; display: flex; align-items: center;
        justify-content: center;
        &.on { background: $wa-accent; border-color: $wa-accent; } }
      .g-lbl { font-size: 24rpx; color: $wa-muted; }
      &.on .g-lbl { color: $wa-accent; font-weight: 600; }
    }
  }
  .countbar { display: flex; align-items: center; gap: 12rpx; margin-bottom: 16rpx; padding: 0 8rpx;
    .c-txt { flex: 1; font-size: 24rpx; color: $wa-ink; font-weight: 600; }
    .c-clear { font-size: 24rpx; color: $wa-accent; }
  }
  .hint.empty { display: flex; flex-direction: column; align-items: center; gap: 24rpx;
    .empty-act { font-size: 24rpx; color: $wa-accent; background: transparent;
      border: 1.5px solid $wa-accent; border-radius: 999rpx; padding: 0 32rpx; line-height: 56rpx; }
  }
  // 分组组头：楼栋 + 单数 + 最早等待
  .group-head { display: flex; align-items: center; gap: 16rpx; background: $wa-card;
    border-radius: $wa-radius; padding: 14rpx 24rpx; margin-bottom: 12rpx;
    border-left: 6rpx solid $wa-accent;
    .gh-name { flex: 1; font-size: 26rpx; color: $wa-ink; font-weight: 700; }
    .gh-num { font-size: 22rpx; color: $wa-accent; }
    .gh-wait { font-size: 22rpx; color: #c47b00; }
  }
  .card { background: $wa-card; border-radius: $wa-radius; padding: 24rpx 28rpx; margin-bottom: 20rpx;
    // 勾选态描边（§73）：inset 描边避免占位导致卡片抖动
    &.selected { box-shadow: inset 0 0 0 1.5px $wa-accent; }
    .row { display: flex; align-items: center; gap: 16rpx; }
    .head { .pick { width: 40rpx; height: 40rpx; border-radius: 10rpx; border: 1.5px solid $wa-rule;
        flex: none; display: flex; align-items: center; justify-content: center;
        text { font-size: 24rpx; color: #fff; line-height: 1; }
        &.on { background: $wa-accent; border-color: $wa-accent; } }
      .code { font-size: 28rpx; color: $wa-ink; font-weight: 700; flex: 1; }
      .unprinted { font-size: 20rpx; color: #d4380d; border: 1px solid #ffb4b0; background: #fff5f4;
        border-radius: 8rpx; padding: 2rpx 10rpx; }
      .time { font-size: 24rpx; color: $wa-muted; }
      .route { font-size: 20rpx; color: $wa-accent; border: 1px solid $wa-accent;
        border-radius: 8rpx; padding: 2rpx 10rpx; }
    }
    // 顾客催单行（§78）：蓝色标签 + 催单时间 + 「已知晓」按钮
    .urge-row { padding-top: 12rpx; display: flex; align-items: center; gap: 12rpx;
      .urge-tag { font-size: 22rpx; color: #fff; background: #1677ff; border-radius: 8rpx;
        padding: 2rpx 12rpx; font-weight: 600; }
      .urge-time { flex: 1; font-size: 22rpx; color: #0958d9; }
      .urge-ack { margin: 0; flex: none; height: 52rpx; line-height: 52rpx; padding: 0 20rpx;
        background: #1677ff; color: #fff; font-size: 22rpx; border-radius: 999rpx; border: none;
        &[disabled] { opacity: .45; } }
    }
    .dest { padding-top: 12rpx; .dest-txt { font-size: 26rpx; color: $wa-ink; flex: 1; }
      .slot { font-size: 22rpx; color: $wa-muted; }
    }
    .ext { padding-top: 10rpx; gap: 12rpx;
      .ext-txt { font-size: 22rpx; color: $wa-accent; }
      .ext-no { font-size: 22rpx; color: $wa-muted; word-break: break-all; }
    }
    // 顾客脱敏手机（§74）：点击复制，弱化展示避免与备注抢眼
    .phone { padding-top: 8rpx; gap: 10rpx;
      .phone-lbl { font-size: 24rpx; color: $wa-muted; letter-spacing: 2rpx; }
      .phone-copy { font-size: 22rpx; color: $wa-accent; }
    }
    // 号码保护中：脱敏号不可拨打，提示改走站内消息/客服
    .phone-hint { padding-top: 0;
      .phone-hint-txt { font-size: 22rpx; color: $wa-muted; line-height: 1.5; } }
    .code-row { padding-top: 10rpx;
      .code-label { font-size: 22rpx; color: $wa-muted; }
      .code-val { font-size: 32rpx; font-weight: 700; letter-spacing: 4rpx; color: $wa-accent; }
    }
    .note { margin-top: 10rpx; background: #fff7e6; border-left: 6rpx solid #ff9800; border-radius: 8rpx; padding: 10rpx 16rpx;
      .note-txt { font-size: 24rpx; color: #b25f00; word-break: break-all; }
    }
    .lines { border-top: 1rpx solid $wa-rule; margin-top: 16rpx; padding-top: 8rpx;
      .line { display: flex; align-items: center; gap: 12rpx; padding: 8rpx 0;
        .l-img { width: 56rpx; height: 56rpx; border-radius: 8rpx; flex: none; }
        .l-name { flex: 1; font-size: 26rpx; color: $wa-ink; }
        .l-qty { font-size: 26rpx; color: $wa-muted; }
      }
    }
    .foot { padding-top: 16rpx;
      .rider { flex: 1; font-size: 24rpx; color: $wa-muted; }
      .total { font-size: 30rpx; color: $wa-ink; font-weight: 700; margin-right: 8rpx; }
      .act { background: $wa-accent; color: #fff; font-size: 28rpx; border-radius: $wa-radius;
        padding: 0 32rpx; line-height: 64rpx; }
      .act.ghost { background: transparent; border: 1.5px solid $wa-accent; color: $wa-accent;
        padding: 0 20rpx; }
      // 拒单为不可逆操作：危险色 + 置于按钮链末尾，降低误触
      .act.reject { border-color: #ff4d4f; color: #d4380d; }
    }
  }
}
// 交接取证（R1/R3）：送达前拍照，九宫格缩略图 + 删除 + 新增
.ev-grid { display: flex; flex-wrap: wrap; gap: 16rpx; margin: 8rpx 0 12rpx; }
.ev-item { position: relative; width: 180rpx; height: 180rpx; border-radius: 12rpx; overflow: hidden; background: #f5f5f5;
  .ev-img { width: 100%; height: 100%; }
  .ev-del { position: absolute; right: 0; top: 0; width: 40rpx; height: 40rpx; line-height: 40rpx; text-align: center;
    background: rgba(0, 0, 0, 0.55); color: #fff; font-size: 24rpx; border-bottom-left-radius: 12rpx; }
}
.ev-add { width: 180rpx; height: 180rpx; border: 2rpx dashed $wa-rule; border-radius: 12rpx;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6rpx; color: $wa-muted;
  .ev-add-plus { font-size: 44rpx; line-height: 1; }
  .ev-add-txt { font-size: 22rpx; }
}
</style>
