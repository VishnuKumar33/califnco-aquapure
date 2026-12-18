import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { Ionicons } from '@expo/vector-icons';

interface Props {
  visible: boolean;
  amountInINR: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  onSuccess: (paymentId: string) => void;
  onCancel: () => void;
}

export function RazorpayModal({
  visible,
  amountInINR,
  customerName,
  customerEmail,
  customerPhone,
  onSuccess,
  onCancel,
}: Props) {
  const keyId = process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID || '';
  const hasRealTestKey = keyId.startsWith('rzp_test_') && !keyId.includes('xxxx');

  const html = hasRealTestKey
    ? `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
      </head>
      <body style="font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#f8fafc;">
        <div style="text-align:center;padding:24px;">
          <h3>Opening Razorpay Test Checkout...</h3>
          <p style="color:#64748b;font-size:14px;">Amount: ₹${amountInINR.toLocaleString('en-IN')}</p>
        </div>
        <script>
          var options = {
            key: "${keyId}",
            amount: ${Math.round(amountInINR * 100)},
            currency: "INR",
            name: "Califnco AquaPure",
            description: "Water Purifier Order (Test Mode)",
            prefill: {
              name: "${customerName}",
              email: "${customerEmail}",
              contact: "${customerPhone}"
            },
            theme: { color: "#0284c7" },
            handler: function (response) {
              window.ReactNativeWebView.postMessage(JSON.stringify({
                status: "success",
                paymentId: response.razorpay_payment_id
              }));
            },
            modal: {
              ondismiss: function() {
                window.ReactNativeWebView.postMessage(JSON.stringify({ status: "cancel" }));
              }
            }
          };
          var rzp = new Razorpay(options);
          rzp.open();
        </script>
      </body>
    </html>
  `
    : `
    <!DOCTYPE html>
    <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <style>
          body { font-family: -apple-system, sans-serif; background: #f1f5f9; margin: 0; padding: 20px; }
          .card { background: #fff; border-radius: 16px; padding: 20px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); max-width: 400px; margin: 24px auto; }
          .badge { display: inline-block; background: #fef3c7; color: #92400e; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 99px; }
          h2 { margin: 12px 0 4px; font-size: 20px; color: #0f172a; }
          .amt { font-size: 28px; font-weight: 800; color: #0284c7; margin: 8px 0 16px; }
          .info { font-size: 13px; color: #475569; background: #f8fafc; padding: 12px; border-radius: 10px; margin-bottom: 16px; }
          button { width: 100%; border: 0; border-radius: 12px; padding: 14px; font-size: 15px; font-weight: 700; cursor: pointer; }
          .pay { background: #0284c7; color: #fff; margin-bottom: 10px; }
          .cancel { background: #e2e8f0; color: #334155; }
        </style>
      </head>
      <body>
        <div class="card">
          <span class="badge">RAZORPAY TEST MODE</span>
          <h2>Califnco AquaPure</h2>
          <div class="amt">₹${amountInINR.toLocaleString('en-IN')}</div>
          <div class="info">
            <strong>Test Card:</strong> 4111 1111 1111 1111<br/>
            <strong>Expiry:</strong> 12/28 • <strong>CVV:</strong> 123<br/>
            <span style="font-size:11px;color:#64748b;">Set EXPO_PUBLIC_RAZORPAY_KEY_ID for live Razorpay modal</span>
          </div>
          <button class="pay" onclick="payNow()">Pay ₹${amountInINR.toLocaleString('en-IN')} (Test Success)</button>
          <button class="cancel" onclick="cancelNow()">Cancel</button>
        </div>
        <script>
          function payNow() {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              status: "success",
              paymentId: "pay_test_" + Date.now()
            }));
          }
          function cancelNow() {
            window.ReactNativeWebView.postMessage(JSON.stringify({ status: "cancel" }));
          }
        </script>
      </body>
    </html>
  `;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Razorpay Test Checkout</Text>
          <TouchableOpacity onPress={onCancel}>
            <Ionicons name="close" size={24} color="#0f172a" />
          </TouchableOpacity>
        </View>
        <WebView
          originWhitelist={['*']}
          source={{ html }}
          onMessage={(event) => {
            try {
              const data = JSON.parse(event.nativeEvent.data);
              if (data.status === 'success' && data.paymentId) {
                onSuccess(data.paymentId);
              } else {
                onCancel();
              }
            } catch {
              onCancel();
            }
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f8fafc', paddingTop: 42 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    backgroundColor: '#fff',
  },
  headerTitle: { fontSize: 16, fontWeight: '700', color: '#0f172a' },
});
