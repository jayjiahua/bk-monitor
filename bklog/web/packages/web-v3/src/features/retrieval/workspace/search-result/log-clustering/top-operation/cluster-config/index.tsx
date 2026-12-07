/*
 * Tencent is pleased to support the open source community by making
 * 蓝鲸智云PaaS平台 (BlueKing PaaS) available.
 *
 * Copyright (C) 2021 THL A29 Limited, a Tencent company.  All rights reserved.
 *
 * 蓝鲸智云PaaS平台 (BlueKing PaaS) is licensed under the MIT License.
 *
 * License for 蓝鲸智云PaaS平台 (BlueKing PaaS):
 *
 * ---------------------------------------------------
 * Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated
 * documentation files (the "Software"), to deal in the Software without restriction, including without limitation
 * the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and
 * to permit persons to whom the Software is furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all copies or substantial portions of
 * the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO
 * THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF
 * CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS
 * IN THE SOFTWARE.
 */

import { computed, defineComponent, inject } from 'vue';
import { Button as TButton, Drawer as TDrawer, Tooltip as TTooltip } from 'tdesign-vue-next';
import useDialogVisible from '@/shared/global/overlay/use-dialog-visible';
import useLocale from '@/shared/composables/use-locale';
import { quixPage } from '../../quix-page';
import DisableDialog from './disable-dialog/index';
import EditConfig from './edit-config/index';
import './index.scss';

export default defineComponent({
  name: 'ClusterConfig',
  components: {
    EditConfig,
  },
  props: {
    indexId: {
      type: String,
      require: true,
    },
    totalFields: {
      type: Array,
      default: () => [],
    },
    isExternal: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['status-change', 'statusChange'],
  setup(props, { emit, expose }) {
    const { t } = useLocale();
    const quix = inject(quixPage, undefined);

    const { visible: showEditConfig, zIndex, setVisible } = useDialogVisible(false, { type: 'slider' });
    const {
      visible: showDisableDialog,
      zIndex: disableDialogZIndex,
      setVisible: setDisableDialogVisible,
    } = useDialogVisible(false);

    /** 旧链路没有 quix 状态，不提供停用入口；配置更新中置灰 */
    const disableEntry = computed(() => {
      const phase = quix?.value?.phase;
      if (phase === 'running' || phase === 'enabling') return 'enabled';
      if (phase === 'updating') return 'disabled';
      return null;
    });

    const handleShowEditConfig = () => {
      setVisible(true);
    };

    const handleBeforeClose = () => {
      setTimeout(() => {
        setVisible(false);
      });
    };

    const handleOpenDisableDialog = (e: MouseEvent) => {
      e.stopPropagation();
      if (disableEntry.value !== 'enabled') return;
      setDisableDialogVisible(true);
    };

    const handleDisableSuccess = () => {
      setVisible(false);
      emit('status-change');
    };

    expose({
      show: handleShowEditConfig,
    });

    const renderDisableEntry = () => {
      if (!disableEntry.value) return null;
      return (
        <TTooltip
          content={
            disableEntry.value === 'disabled'
              ? t('聚类配置正在更新，请完成后再停用')
              : t('停止聚类并删除聚类告警策略和邮件订阅，原始日志不受影响')
          }
          placement='bottom-right'
        >
          <span class='cluster-disable-entry'>
            <TButton
              theme='danger'
              variant='outline'
              size='small'
              disabled={disableEntry.value === 'disabled'}
              onClick={handleOpenDisableDialog}
            >
              {t('停用聚类')}
            </TButton>
          </span>
        </TTooltip>
      );
    };

    return () => (
      <div class='cluster-config-operate-main' onClick={handleShowEditConfig}>
        <log-icon type='setting-line' class='icon' />
        <span>{t('聚类设置')}</span>
        <TDrawer
          visible={showEditConfig.value}
          size='1140px'
          attach='body'
          zIndex={zIndex.value}
          footer={false}
          closeBtn={false}
          closeOnOverlayClick={true}
          closeOnEscKeydown={false}
          drawerClassName='cluster-settings-drawer'
          onClose={handleBeforeClose}
          v-slots={{
            header: () => (
              <div class='cluster-settings-header'>
                <button
                  type='button'
                  class='cluster-settings-close'
                  aria-label={t('关闭')}
                  onClick={handleBeforeClose}
                >
                  <log-icon common type='angle-right' />
                </button>
                <span class='cluster-settings-title'>{t('聚类设置')}</span>
                {renderDisableEntry()}
              </div>
            ),
            body: () =>
              showEditConfig.value ? (
                <EditConfig
                  indexId={props.indexId}
                  totalFields={props.totalFields}
                  isExternal={props.isExternal}
                  onClose={() => setVisible(false)}
                />
              ) : null,
          }}
        />
        {disableEntry.value && props.indexId && (
          <DisableDialog
            visible={showDisableDialog.value}
            indexId={props.indexId}
            zIndex={disableDialogZIndex.value}
            onUpdate:visible={(visible: boolean) => setDisableDialogVisible(visible)}
            onSuccess={handleDisableSuccess}
            onFailed={() => emit('status-change')}
          />
        )}
      </div>
    );
  },
});
