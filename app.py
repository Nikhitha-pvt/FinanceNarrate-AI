import streamlit as st
import pandas as pd
import plotly.graph_objects as go

from data_loader import load_data_from_csv
from analysis import apply_rules, generate_structured_insights
from anomaly import detect_anomalies
from llm_service import generate_summary_with_llm

st.set_page_config(page_title="FinanceNarrate AI", layout="wide")

st.title("FinanceNarrate AI: Executive Financial Insight Engine")

uploaded_file = st.file_uploader("Upload CSV Financial Data", type=["csv"])

if uploaded_file is not None:
    content = uploaded_file.getvalue().decode('utf-8')
    
    with st.spinner("Processing Data..."):
        df = load_data_from_csv(content)
        df = apply_rules(df)
        df = detect_anomalies(df)
        
        insights = generate_structured_insights(df)
        summary = generate_summary_with_llm(insights)
    
    # Create two columns for layout
    col1, col2 = st.columns([2, 1])
    
    with col1:
        st.header("Executive Summary")
        st.markdown(summary, unsafe_allow_html=True)
        
        st.header("Financial Visualizations")
        
        fig = go.Figure()
        
        months = df['month'] if 'month' in df.columns else df.index
        
        fig.add_trace(go.Scatter(x=months, y=df['revenue'], mode='lines+markers', name='Revenue'))
        fig.add_trace(go.Scatter(x=months, y=df['expenses'], mode='lines+markers', name='Expenses'))
        fig.add_trace(go.Bar(x=months, y=df['profit'], name='Profit', marker_color='rgba(50, 171, 96, 0.6)'))
        
        # Highlight anomalies
        if 'revenue_anomaly' in df.columns:
            rev_anomalies = df[df['revenue_anomaly']]
            if not rev_anomalies.empty:
                fig.add_trace(go.Scatter(x=rev_anomalies['month'], y=rev_anomalies['revenue'],
                                         mode='markers', marker=dict(color='red', size=12, symbol='x'),
                                         name='Revenue Anomaly'))
                                         
        if 'expense_anomaly' in df.columns:
            exp_anomalies = df[df['expense_anomaly']]
            if not exp_anomalies.empty:
                fig.add_trace(go.Scatter(x=exp_anomalies['month'], y=exp_anomalies['expenses'],
                                         mode='markers', marker=dict(color='orange', size=12, symbol='x'),
                                         name='Expense Anomaly'))

        fig.update_layout(title='Revenue, Expenses & Profit over Time', xaxis_title='Month', yaxis_title='Amount')
        st.plotly_chart(fig, use_container_width=True)
        
    with col2:
        st.header("Structured Insights")
        st.json(insights)
        
    st.header("Processed Data")
    st.dataframe(df)
